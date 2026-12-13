import { beforeEach, describe, expect, it } from 'vitest';
import { createEvent, seatsLeft, validEvent } from './support/events.js';
import { NOW, setupTestApp } from './support/testApp.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool, setNow } = setupTestApp();
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
const REFUND_ID = /^RFD-[0-9A-F]{12}$/;
const eventStart = new Date(validEvent.startsAt);
let admin: TestUser;
let user: TestUser;
let eventId: string;

beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
  admin = await registerAdmin(api, pool);
  user = await registerUser(api);
  eventId = (await createEvent(api, admin, { seatsAvailable: 10, price: 100 })).id;
});

const book = async (tickets: number, as = user, id = eventId) =>
  (await api.post(`/api/events/${id}/book`).set(as.auth).send({ tickets })).body.booking;
const myBookings = async (as = user) =>
  (await api.get('/api/bookings/me').set(as.auth)).body.bookings;
const adminCancel = (id: string) => api.post(`/api/admin/bookings/${id}/cancel`).set(admin.auth);
const cancelEvent = (id = eventId) => api.post(`/api/events/${id}/cancel`).set(admin.auth);

it('keeps regular users out of the admin booking endpoints', async () => {
  const { id, ticketCode } = await book(1);
  for (const attempt of [
    api.get('/api/admin/bookings?status=confirmed'),
    api.get(`/api/admin/events/${eventId}/bookings`),
    api.get(`/api/admin/bookings/by-code/${ticketCode}`),
    api.post(`/api/admin/bookings/${id}/cancel`),
    api.post(`/api/events/${eventId}/cancel`),
  ]) {
    expect((await attempt.set(user.auth)).status).toBe(403);
  }
  expect((await myBookings())[0].status).toBe('confirmed');
});

describe('refunds', () => {
  it('are recorded when a user cancels a paid booking', async () => {
    const { id, paymentId } = await book(2);
    const res = await api.post(`/api/bookings/${id}/cancel`).set(user.auth);
    expect(res.body.booking).toMatchObject({
      paymentId,
      refundId: expect.stringMatching(REFUND_ID),
      cancelledBy: 'user',
    });
    expect((await myBookings())[0].refundId).toBe(res.body.booking.refundId);
  });

  it('are not recorded for a free booking', async () => {
    const free = await createEvent(api, admin, { code: 'FREE-01', price: 0 });
    const { id } = await book(1, user, free.id);
    expect((await adminCancel(id)).body.booking).toMatchObject({
      status: 'cancelled',
      refundId: null,
    });
  });
});

describe('GET /api/admin/events/:id/bookings', () => {
  it('shows who booked, how many tickets and the references', async () => {
    const booking = await book(3);
    await book(1, await registerUser(api, 'Ravi'));
    const res = await api.get(`/api/admin/events/${eventId}/bookings`).set(admin.auth);
    expect(res.status).toBe(200);
    expect(res.body.event).toMatchObject({ id: eventId, name: validEvent.name, ticketsSold: 4 });
    expect(res.body.bookings).toHaveLength(2);
    expect(res.body.bookings).toContainEqual({
      ...booking,
      customer: { name: 'Asha', email: 'asha@example.com' },
    });
  });

  it('answers 404 for an unknown event', async () => {
    const res = await api.get(`/api/admin/events/${UNKNOWN_ID}/bookings`).set(admin.auth);
    expect(res.status).toBe(404);
  });
});

describe('GET /api/admin/bookings', () => {
  const list = (status: string) => api.get(`/api/admin/bookings?status=${status}`).set(admin.auth);

  it('lists the confirmed bookings of every event with their customers, newest first', async () => {
    const other = await createEvent(api, admin, { code: 'JAZZ-01', name: 'Jazz' });
    await book(1);
    setNow(new Date(NOW.getTime() + 1000));
    await book(2, await registerUser(api, 'Ravi'), other.id);
    await adminCancel((await book(3)).id);

    const { bookings } = (await list('confirmed')).body;
    expect(bookings).toHaveLength(2);
    expect(bookings[0]).toMatchObject({
      tickets: 2,
      event: { name: 'Jazz' },
      customer: { name: 'Ravi', email: 'ravi@example.com' },
      paymentId: expect.any(String),
    });
    expect(bookings[1]).toMatchObject({ tickets: 1, customer: { name: 'Asha' } });
  });

  it('lists cancelled bookings with their refunds, last cancelled first', async () => {
    const first = await book(1);
    const second = await book(2);
    await adminCancel(second.id);
    setNow(new Date(NOW.getTime() + 1000));
    await api.post(`/api/bookings/${first.id}/cancel`).set(user.auth);

    const { bookings } = (await list('cancelled')).body;
    expect(bookings.map((b: { id: string }) => b.id)).toEqual([first.id, second.id]);
    expect(bookings[0]).toMatchObject({
      cancelledBy: 'user',
      refundId: expect.stringMatching(REFUND_ID),
      customer: { email: 'asha@example.com' },
    });
  });

  it('requires a known status', async () => {
    expect((await list('lost')).body.error.fields).toHaveProperty('status');
    expect((await list('')).status).toBe(400);
  });
});

describe('GET /api/admin/bookings/by-code/:ticketCode', () => {
  const find = (code: string) =>
    api.get(`/api/admin/bookings/by-code/${encodeURIComponent(code)}`).set(admin.auth);

  it('finds a booking, ignoring case and surrounding spaces', async () => {
    const { id, ticketCode } = await book(2);
    const res = await find(` ${ticketCode.toLowerCase()} `);
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({ id, tickets: 2, customer: { name: 'Asha' } });
  });

  it('answers 404 for an unknown code', async () => {
    const res = await find('TKT-000000000000');
    expect(res.status).toBe(404);
    expect(res.body.error.message).toBe('No booking has this ticket code.');
  });
});

describe('POST /api/admin/bookings/:id/cancel', () => {
  it("cancels anyone's booking, refunds it and returns the seats", async () => {
    const { id } = await book(4);
    const res = await adminCancel(id);
    expect(res.status).toBe(200);
    expect(res.body.booking).toMatchObject({
      status: 'cancelled',
      cancelledAt: NOW.toISOString(),
      cancelledBy: 'admin',
      refundId: expect.stringMatching(REFUND_ID),
      customer: { name: 'Asha' },
    });
    expect(await seatsLeft(api, user, eventId)).toBe(10);
  });

  it('follows the same rules as a user cancelling', async () => {
    const { id } = await book(1);
    const other = await book(1);
    await adminCancel(id);
    expect((await adminCancel(id)).body.error.code).toBe('ALREADY_CANCELLED');
    expect((await adminCancel(UNKNOWN_ID)).status).toBe(404);
    setNow(eventStart);
    expect((await adminCancel(other.id)).body.error.code).toBe('EVENT_STARTED');
  });
});

describe('POST /api/events/:id/cancel', () => {
  it('cancels and refunds every confirmed booking', async () => {
    const ravi = await registerUser(api, 'Ravi');
    const earlier = await book(1);
    await api.post(`/api/bookings/${earlier.id}/cancel`).set(user.auth);
    const { refundId } = (await myBookings())[0];
    await book(2);
    await book(3, ravi);

    const res = await cancelEvent();
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ cancelledBookings: 2, refundedAmount: 500 });

    const all = [...(await myBookings()), ...(await myBookings(ravi))];
    expect(all.map((b) => b.status)).toEqual(['cancelled', 'cancelled', 'cancelled']);
    expect(new Set(all.map((b) => b.refundId)).size).toBe(3);
    // A booking that was already cancelled is left alone.
    expect(all.find((b) => b.id === earlier.id)).toMatchObject({ refundId, cancelledBy: 'user' });
    expect((await myBookings(ravi))[0].cancelledBy).toBe('admin');
  });

  it('hides the event from users and stops further changes to it', async () => {
    await cancelEvent();
    expect((await api.get('/api/events').set(user.auth)).body.events).toEqual([]);
    for (const attempt of [
      api.post(`/api/events/${eventId}/book`).send({ tickets: 1 }),
      api.put(`/api/events/${eventId}`).send({ name: 'Back on' }),
      api.post(`/api/events/${eventId}/add-seats`).send({ seats: 5 }),
      api.post(`/api/events/${eventId}/cancel`),
    ]) {
      const res = await attempt.set(admin.auth);
      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('EVENT_CANCELLED');
    }
  });

  it('is refused once the event has started, and for an unknown event', async () => {
    setNow(eventStart);
    expect((await cancelEvent()).body.error.code).toBe('EVENT_STARTED');
    expect((await cancelEvent(UNKNOWN_ID)).status).toBe(404);
  });

  it('copes with bookings and cancellations arriving at the same moment', async () => {
    const bookings = [await book(1), await book(1), await book(1)];
    const results = await Promise.all([
      ...bookings.map((b) => api.post(`/api/bookings/${b.id}/cancel`).set(user.auth)),
      cancelEvent(),
      api.post(`/api/events/${eventId}/book`).set(user.auth).send({ tickets: 2 }),
    ]);
    expect(results.filter((res) => res.status >= 500)).toEqual([]);
    expect((await myBookings()).every((b: { status: string }) => b.status === 'cancelled')).toBe(true);
    const { rows } = await pool.query('SELECT seats_available FROM events WHERE id = $1', [eventId]);
    expect(rows[0].seats_available).toBe(10);
  });
});
