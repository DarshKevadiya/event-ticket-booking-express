import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it } from 'vitest';
import { createEvent, validEvent } from './support/events.js';
import { setupTestApp } from './support/testApp.js';
import { testConfig } from './support/testConfig.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool, setNow } = setupTestApp();
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
  admin = await registerAdmin(api, pool);
  user = await registerUser(api);
});

describe('authentication', () => {
  it('rejects a missing, malformed or forged token', async () => {
    const forged = jwt.sign({}, 'some-other-secret-some-other-secret', { subject: admin.id });
    for (const header of ['', 'Bearer', 'Bearer nonsense', `Bearer ${forged}`]) {
      const res = await api.get('/api/events').set('Authorization', header);
      expect(res.status).toBe(401);
    }
  });

  it('rejects an expired token', async () => {
    const expired = jwt.sign({}, testConfig.jwtSecret, { subject: user.id, expiresIn: -1 });
    const res = await api.get('/api/events').set('Authorization', `Bearer ${expired}`);
    expect(res.status).toBe(401);
  });

  it('rejects the token of a user who no longer exists', async () => {
    await pool.query('DELETE FROM users WHERE id = $1', [user.id]);
    expect((await api.get('/api/events').set(user.auth)).status).toBe(401);
  });

  it('keeps regular users out of every admin endpoint', async () => {
    const event = await createEvent(api, admin);
    const attempts = [
      api.post('/api/events').send(validEvent),
      api.put(`/api/events/${event.id}`).send({ name: 'Hacked' }),
      api.delete(`/api/events/${event.id}`),
      api.post(`/api/events/${event.id}/add-seats`).send({ seats: 5 }),
    ];
    for (const attempt of attempts) {
      const res = await attempt.set(user.auth);
      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('FORBIDDEN');
    }
  });
});

describe('POST /api/events', () => {
  it('creates an event with every required attribute', async () => {
    const res = await api.post('/api/events').set(admin.auth).send(validEvent);
    expect(res.status).toBe(201);
    expect(res.body.event).toEqual({ id: expect.any(String), ...validEvent });
  });

  it('rejects an event code that exists, ignoring case and spaces', async () => {
    await createEvent(api, admin);
    const res = await api
      .post('/api/events')
      .set(admin.auth)
      .send({ ...validEvent, code: ' rock-01 ' });
    expect(res.status).toBe(409);
    expect(res.body.error).toEqual({
      code: 'EVENT_CODE_TAKEN',
      message: 'Event code "ROCK-01" is already in use.',
    });
  });

  it.each([
    ['code', 'has spaces'],
    ['name', ''],
    ['venue', undefined],
    ['category', 'wedding'],
    ['startsAt', 'tomorrow'],
    ['startsAt', '2030-06-01T11:59:59.000Z'], // one second before NOW
    ['price', -1],
    ['price', 10.999],
    ['price', '10'],
    ['seatsAvailable', 1.5],
    ['seatsAvailable', -1],
    ['seatsAvailable', 1_000_001],
  ])('rejects %s = %j', async (field, value) => {
    const res = await api
      .post('/api/events')
      .set(admin.auth)
      .send({ ...validEvent, [field]: value });
    expect(res.status).toBe(400);
    expect(res.body.error.fields).toHaveProperty(field);
  });
});

describe('GET /api/events', () => {
  it('lists upcoming events, soonest first', async () => {
    await createEvent(api, admin, { code: 'LATER', startsAt: '2030-09-01T10:00:00.000Z' });
    await createEvent(api, admin, { code: 'SOON', startsAt: '2030-06-02T10:00:00.000Z' });
    const res = await api.get('/api/events').set(user.auth);
    expect(res.status).toBe(200);
    expect(res.body.events.map((e: { code: string }) => e.code)).toEqual(['SOON', 'LATER']);
  });

  it('drops an event at the moment it starts', async () => {
    await createEvent(api, admin);
    setNow(new Date(validEvent.startsAt));
    const res = await api.get('/api/events').set(user.auth);
    expect(res.body.events).toEqual([]);
  });
});

describe('PUT /api/events/:id', () => {
  it('updates the supplied details and keeps the rest', async () => {
    const event = await createEvent(api, admin);
    const res = await api
      .put(`/api/events/${event.id}`)
      .set(admin.auth)
      .send({ name: 'Renamed', price: 750 });
    expect(res.status).toBe(200);
    expect(res.body.event).toEqual({ ...event, name: 'Renamed', price: 750 });
  });

  it('lets an event keep its own code', async () => {
    const event = await createEvent(api, admin);
    const res = await api.put(`/api/events/${event.id}`).set(admin.auth).send(validEvent);
    expect(res.status).toBe(200);
  });

  it('rejects a code used by another event', async () => {
    await createEvent(api, admin, { code: 'TAKEN' });
    const event = await createEvent(api, admin);
    const res = await api
      .put(`/api/events/${event.id}`)
      .set(admin.auth)
      .send({ code: 'taken' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EVENT_CODE_TAKEN');
  });

  it('rejects invalid details, a past date and an empty update', async () => {
    const event = await createEvent(api, admin);
    for (const body of [{ price: -5 }, { startsAt: '2020-01-01T00:00:00Z' }, {}]) {
      const res = await api.put(`/api/events/${event.id}`).set(admin.auth).send(body);
      expect(res.status).toBe(400);
    }
  });

  it.each([UNKNOWN_ID, 'not-a-uuid'])('answers 404 for id %s', async (id) => {
    const res = await api.put(`/api/events/${id}`).set(admin.auth).send({ name: 'X' });
    expect(res.status).toBe(404);
  });
});

describe('DELETE /api/events/:id', () => {
  it('removes the event and frees its code', async () => {
    const event = await createEvent(api, admin);
    expect((await api.delete(`/api/events/${event.id}`).set(admin.auth)).status).toBe(204);
    expect((await api.get('/api/events').set(user.auth)).body.events).toEqual([]);
    await createEvent(api, admin); // same code again
  });

  it('answers 404 for an unknown or already deleted event', async () => {
    const event = await createEvent(api, admin);
    await api.delete(`/api/events/${event.id}`).set(admin.auth);
    for (const id of [event.id, UNKNOWN_ID]) {
      expect((await api.delete(`/api/events/${id}`).set(admin.auth)).status).toBe(404);
    }
  });
});

describe('POST /api/events/:id/add-seats', () => {
  it('adds to the seats available', async () => {
    const event = await createEvent(api, admin);
    const res = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set(admin.auth)
      .send({ seats: 50 });
    expect(res.status).toBe(200);
    expect(res.body.event.seatsAvailable).toBe(150);
  });

  it.each([0, -5, 2.5, '50', undefined])('rejects seats = %j', async (seats) => {
    const event = await createEvent(api, admin);
    const res = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set(admin.auth)
      .send({ seats });
    expect(res.status).toBe(400);
  });

  it('rejects a total above the seat limit', async () => {
    const event = await createEvent(api, admin);
    const res = await api
      .post(`/api/events/${event.id}/add-seats`)
      .set(admin.auth)
      .send({ seats: 1_000_000 });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SEAT_LIMIT_EXCEEDED');
  });

  it('answers 404 for an unknown event', async () => {
    const res = await api
      .post(`/api/events/${UNKNOWN_ID}/add-seats`)
      .set(admin.auth)
      .send({ seats: 5 });
    expect(res.status).toBe(404);
  });
});
