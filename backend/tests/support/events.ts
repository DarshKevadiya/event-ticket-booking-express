import type TestAgent from 'supertest/lib/agent.js';
import type { TestUser } from './users.js';

export const validEvent = {
  code: 'ROCK-01',
  name: 'Monsoon Rock Night',
  venue: 'Riverside Arena',
  category: 'concert',
  startsAt: '2030-07-01T18:00:00.000Z',
  price: 499.5,
  seatsAvailable: 100,
};

/** Creates an event through the API and returns it. */
export async function createEvent(
  api: TestAgent,
  admin: TestUser,
  overrides: Partial<typeof validEvent> = {},
) {
  const res = await api
    .post('/api/events')
    .set(admin.auth)
    .send({ ...validEvent, ...overrides });
  if (res.status !== 201) throw new Error(`create failed: ${JSON.stringify(res.body)}`);
  return res.body.event as typeof validEvent & { id: string };
}

/** Reads the seats left through the public listing. */
export async function seatsLeft(api: TestAgent, user: TestUser, id: string): Promise<number> {
  const res = await api.get('/api/events').set(user.auth);
  return res.body.events.find((event: { id: string }) => event.id === id).seatsAvailable;
}
