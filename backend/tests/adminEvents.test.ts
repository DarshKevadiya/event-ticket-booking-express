import { beforeEach, describe, expect, it } from 'vitest';
import { createEvent, validEvent } from './support/events.js';
import { setupTestApp } from './support/testApp.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool, setNow } = setupTestApp();
let admin: TestUser;
let user: TestUser;
let rock: { id: string };
let jazz: { id: string };

// "Rock" starts on 1 July and "Jazz" on 1 August, with the clock at 1 June.
beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
  admin = await registerAdmin(api, pool);
  user = await registerUser(api);
  rock = await createEvent(api, admin, { name: 'Rock', price: 100, seatsAvailable: 10 });
  jazz = await createEvent(api, admin, {
    name: 'Jazz',
    code: 'JAZZ-01',
    price: 50,
    seatsAvailable: 20,
    startsAt: '2030-08-01T18:00:00.000Z',
  });
});

const book = async (id: string, tickets: number) =>
  (await api.post(`/api/events/${id}/book`).set(user.auth).send({ tickets })).body.booking;
const list = (query = '') => api.get(`/api/admin/events${query}`).set(admin.auth);
const names = async (query = '') =>
  (await list(query)).body.events.map((event: { name: string }) => event.name);

describe('GET /api/admin/events', () => {
  it('adds sales to each upcoming event, counting confirmed bookings only', async () => {
    await book(rock.id, 3);
    const dropped = await book(rock.id, 2);
    await api.post(`/api/bookings/${dropped.id}/cancel`).set(user.auth);
    const [first, second] = (await list()).body.events;
    expect(first).toEqual({
      ...validEvent,
      id: rock.id,
      name: 'Rock',
      price: 100,
      seatsAvailable: 7,
      cancelledAt: null,
      ticketsSold: 3,
      revenue: 300,
    });
    expect(second).toMatchObject({ name: 'Jazz', ticketsSold: 0, revenue: 0 });
  });

  it('keeps showing cancelled events, marked as cancelled', async () => {
    await api.post(`/api/events/${rock.id}/cancel`).set(admin.auth);
    const [first] = (await list()).body.events;
    expect(first).toMatchObject({ name: 'Rock', cancelledAt: expect.any(String) });
  });

  it('lists past events separately, most recent first', async () => {
    expect(await names('?when=past')).toEqual([]);
    setNow(new Date(validEvent.startsAt));
    expect(await names('?when=past')).toEqual(['Rock']);
    expect(await names('?when=upcoming')).toEqual(['Jazz']);
    setNow(new Date('2030-09-01T00:00:00.000Z'));
    expect(await names('?when=past')).toEqual(['Jazz', 'Rock']);
  });

  it('can be filtered like the public search', async () => {
    expect(await names('?name=jaz')).toEqual(['Jazz']);
    expect(await names('?minPrice=60')).toEqual(['Rock']);
    setNow(new Date('2030-09-01T00:00:00.000Z'));
    expect(await names('?when=past&name=rock')).toEqual(['Rock']);
  });

  it('rejects an unknown period and invalid filters', async () => {
    expect((await list('?when=someday')).body.error.fields).toHaveProperty('when');
    expect((await list('?minPrice=abc')).body.error.fields).toHaveProperty('minPrice');
  });
});

describe('GET /api/admin/summary', () => {
  const summary = async () => (await api.get('/api/admin/summary').set(admin.auth)).body.summary;

  it('is all zeros before anything exists', async () => {
    await pool.query('TRUNCATE events CASCADE');
    expect(await summary()).toEqual({ ticketsSold: 0, revenue: 0, refunded: 0, seatsLeft: 0 });
  });

  it('adds up sales, refunds and the seats that can still be booked', async () => {
    await book(rock.id, 3);
    const dropped = await book(jazz.id, 2);
    await api.post(`/api/bookings/${dropped.id}/cancel`).set(user.auth);
    expect(await summary()).toEqual({ ticketsSold: 3, revenue: 300, refunded: 100, seatsLeft: 27 });

    await api.post(`/api/events/${jazz.id}/cancel`).set(admin.auth);
    expect((await summary()).seatsLeft).toBe(7);

    setNow(new Date(validEvent.startsAt)); // Rock starts: still sold, no longer bookable.
    expect(await summary()).toEqual({ ticketsSold: 3, revenue: 300, refunded: 100, seatsLeft: 0 });
  });
});

it('keeps regular users out', async () => {
  for (const path of ['/api/admin/events', '/api/admin/summary', '/api/admin/admins']) {
    expect((await api.get(path).set(user.auth)).status).toBe(403);
    expect((await api.get(path)).status).toBe(401);
  }
});
