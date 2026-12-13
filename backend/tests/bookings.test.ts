import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createEvent, seatsLeft, validEvent } from './support/events.js';
import { NOW, setupTestApp } from './support/testApp.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool, setNow } = setupTestApp();
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const eventStart = new Date(validEvent.startsAt);
let admin: TestUser;
let user: TestUser;
let eventId: string;

beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
  admin = await registerAdmin(api, pool);
  user = await registerUser(api);
  eventId = (await createEvent(api, admin, { seatsAvailable: 10, price: 499.99 })).id;
});

const book = (tickets: unknown, as = user, id = eventId) =>
  api.post(`/api/events/${id}/book`).set(as.auth).send({ tickets });
const cancel = (bookingId: string, as = user) =>
  api.post(`/api/bookings/${bookingId}/cancel`).set(as.auth);
const myBookings = async (as = user) =>
  (await api.get('/api/bookings/me').set(as.auth)).body.bookings;

describe('POST /api/events/:id/book', () => {
  it('stores a confirmed booking with every required attribute', async () => {
    const res = await book(3);
    expect(res.status).toBe(201);
    expect(res.body.booking).toEqual({
      id: expect.any(String),
      ticketCode: expect.stringMatching(/^TKT-[0-9A-F]{12}$/),
      paymentId: expect.stringMatching(/^PAY-[0-9A-F]{12}$/),
      userId: user.id,
      event: {
        id: eventId,
        code: validEvent.code,
        name: validEvent.name,
        venue: validEvent.venue,
        category: validEvent.category,
        startsAt: validEvent.startsAt,
      },
      tickets: 3,
      totalPrice: 1499.97,
      bookedAt: NOW.toISOString(),
      status: 'confirmed',
      cancelledAt: null,
      cancelledBy: null,
      refundId: null,
    });
    expect(await seatsLeft(api, user, eventId)).toBe(7);
  });

  it('gives every booking its own ticket code and payment ID', async () => {
    const bookings = [(await book(1)).body.booking, (await book(1)).body.booking];
    expect(new Set(bookings.map((b) => b.ticketCode)).size).toBe(2);
    expect(new Set(bookings.map((b) => b.paymentId)).size).toBe(2);
  });

  it('gives a free booking a ticket code but no payment ID', async () => {
    const free = await createEvent(api, admin, { code: 'FREE-01', price: 0 });
    const { booking } = (await book(2, user, free.id)).body;
    expect(booking.ticketCode).toMatch(/^TKT-/);
    expect(booking.paymentId).toBeNull();
  });

  it('allows booking exactly the seats that are left', async () => {
    expect((await book(10)).status).toBe(201);
    expect(await seatsLeft(api, user, eventId)).toBe(0);
  });

  it.each([0, -1, 1.5, '2', true, null, undefined])(
    'rejects tickets = %j and leaves the seats alone',
    async (tickets) => {
      const res = await book(tickets);
      expect(res.status).toBe(400);
      expect(res.body.error.fields).toHaveProperty('tickets');
      expect(await seatsLeft(api, user, eventId)).toBe(10);
    },
  );

  it('rejects more tickets than seats and leaves the seats alone', async () => {
    const res = await book(11);
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'NOT_ENOUGH_SEATS',
      message: 'Only 10 seats are left for this event.',
    });
    expect(await seatsLeft(api, user, eventId)).toBe(10);
    expect(await myBookings()).toEqual([]);
  });

  it('says when an event is sold out', async () => {
    await book(10);
    const res = await book(1);
    expect(res.status).toBe(409);
    expect(res.body.error.message).toBe('This event is sold out.');
  });

  it('allows booking until the event starts, and not from that moment on', async () => {
    setNow(new Date(eventStart.getTime() - 1));
    expect((await book(1)).status).toBe(201);
    setNow(eventStart);
    const res = await book(1);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('answers 404 for an unknown or deleted event', async () => {
    await api.delete(`/api/events/${eventId}`).set(admin.auth);
    expect((await book(1)).status).toBe(404);
    expect((await book(1, user, UNKNOWN_ID)).status).toBe(404);
  });

  it('requires login', async () => {
    expect((await api.post(`/api/events/${eventId}/book`).send({ tickets: 1 })).status).toBe(401);
  });

  it('never oversells when many people book at the same moment', async () => {
    const results = await Promise.all(Array.from({ length: 8 }, () => book(3)));
    const statuses = results.map((res) => res.status).sort();
    expect(statuses).toEqual([201, 201, 201, 409, 409, 409, 409, 409]);
    expect(await seatsLeft(api, user, eventId)).toBe(1);
  });
});

describe('GET /api/bookings/me', () => {
  it('lists only my bookings, newest first', async () => {
    const other = await registerUser(api, 'Ravi');
    await book(1);
    setNow(new Date(NOW.getTime() + 1000));
    await book(2);
    await book(4, other);
    const bookings = await myBookings();
    expect(bookings.map((b: { tickets: number }) => b.tickets)).toEqual([2, 1]);
  });

  it('shows the same ticket code and payment ID as when booking, even after cancelling', async () => {
    const { id, ticketCode, paymentId } = (await book(2)).body.booking;
    expect((await myBookings())[0]).toMatchObject({ ticketCode, paymentId });
    expect((await cancel(id)).body.booking).toMatchObject({ ticketCode, paymentId });
    expect((await myBookings())[0]).toMatchObject({ ticketCode, paymentId });
  });

  it('keeps the price paid when the event price changes later', async () => {
    await book(2);
    await api.put(`/api/events/${eventId}`).set(admin.auth).send({ price: 9999 });
    expect((await myBookings())[0].totalPrice).toBe(999.98);
  });

  it('requires login', async () => {
    expect((await api.get('/api/bookings/me')).status).toBe(401);
  });
});

describe('POST /api/bookings/:id/cancel', () => {
  let bookingId: string;
  beforeEach(async () => {
    bookingId = (await book(4)).body.booking.id;
  });

  it('marks the booking as cancelled and returns its seats', async () => {
    const res = await cancel(bookingId);
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({
      id: bookingId,
      status: 'cancelled',
      cancelledAt: NOW.toISOString(),
    });
    expect(await seatsLeft(api, user, eventId)).toBe(10);
    expect(await myBookings()).toHaveLength(1); // kept as history
  });

  it('cannot be done twice', async () => {
    await cancel(bookingId);
    const res = await cancel(bookingId);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('ALREADY_CANCELLED');
    expect(await seatsLeft(api, user, eventId)).toBe(10);
  });

  it('returns the seats once when cancelled twice at the same moment', async () => {
    // Holding the event row stops the first cancellation halfway, which guarantees that
    // the second one arrives while the first is still in progress.
    const blocker = await pool.connect();
    await blocker.query('BEGIN');
    await blocker.query('SELECT 1 FROM events WHERE id = $1 FOR UPDATE', [eventId]);
    const cancellations = Promise.all([cancel(bookingId), cancel(bookingId)]);
    await vi.waitFor(async () => {
      const { rows } = await pool.query(
        `SELECT count(*)::int AS waiting FROM pg_stat_activity
         WHERE datname = current_database() AND wait_event_type = 'Lock'`,
      );
      expect(rows[0].waiting).toBe(2);
    });
    await blocker.query('COMMIT');
    blocker.release();

    const results = await cancellations;
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await seatsLeft(api, user, eventId)).toBe(10);
  });

  it('is refused to anyone else, even an admin', async () => {
    for (const someoneElse of [await registerUser(api, 'Ravi'), admin]) {
      expect((await cancel(bookingId, someoneElse)).status).toBe(403);
    }
    expect(await seatsLeft(api, user, eventId)).toBe(6);
  });

  it('is refused once the event has started', async () => {
    setNow(eventStart);
    const res = await cancel(bookingId);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_STARTED');
  });

  it('answers 404 for an unknown booking', async () => {
    expect((await cancel(UNKNOWN_ID)).status).toBe(404);
    expect((await cancel('not-a-uuid')).status).toBe(404);
  });
});

describe('deleting an event that has bookings', () => {
  it('is refused while someone holds tickets', async () => {
    await book(2);
    const res = await api.delete(`/api/events/${eventId}`).set(admin.auth);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_HAS_BOOKINGS');
  });

  it('is allowed once they are cancelled, and the history keeps the event', async () => {
    const { booking } = (await book(2)).body;
    await cancel(booking.id);
    expect((await api.delete(`/api/events/${eventId}`).set(admin.auth)).status).toBe(204);
    expect((await myBookings())[0].event.name).toBe(validEvent.name);
  });
});
