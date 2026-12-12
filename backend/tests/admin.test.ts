import { beforeEach, describe, expect, it } from 'vitest';
import { createOrPromoteAdmin } from '../src/auth/createAdmin.js';
import { DEMO_ADMIN, DEMO_USER, seedDemoData } from '../src/db/seed.js';
import { NOW, setupTestApp } from './support/testApp.js';
import { testConfig } from './support/testConfig.js';
import { PASSWORD, registerUser } from './support/users.js';

const { api, pool } = setupTestApp();
const login = (email: string, password: string) =>
  api.post('/api/auth/login').send({ email, password });

beforeEach(async () => {
  await pool.query('TRUNCATE events CASCADE');
});

describe('createOrPromoteAdmin', () => {
  const input = { name: 'Boss', email: 'Boss@example.com', password: 'boss-password' };

  it('creates an admin who can log in', async () => {
    await createOrPromoteAdmin(pool, testConfig, input);
    const res = await login('boss@example.com', input.password);
    expect(res.body.user.role).toBe('admin');
  });

  it('promotes an existing user without touching their password', async () => {
    await registerUser(api, 'Boss');
    await createOrPromoteAdmin(pool, testConfig, input);
    const res = await login('boss@example.com', PASSWORD);
    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('admin');
  });

  it('applies the same validation as registration', async () => {
    await expect(
      createOrPromoteAdmin(pool, testConfig, { ...input, password: 'short' }),
    ).rejects.toThrow(/8 characters/);
  });
});

describe('seedDemoData', () => {
  it('creates demo accounts and upcoming events in every category', async () => {
    await seedDemoData(pool, testConfig, NOW);
    const admin = await login(DEMO_ADMIN.email, DEMO_ADMIN.password);
    const user = await login(DEMO_USER.email, DEMO_USER.password);
    expect(admin.body.user.role).toBe('admin');
    expect(user.body.user.role).toBe('user');

    const { events } = (
      await api.get('/api/events').set('Authorization', `Bearer ${user.body.token}`)
    ).body;
    const categories = new Set(events.map((event: { category: string }) => event.category));
    expect(categories.size).toBe(4);
    expect(events.some((event: { seatsAvailable: number }) => event.seatsAvailable === 0)).toBe(true);
  });

  it('can run again without duplicating anything', async () => {
    await seedDemoData(pool, testConfig, NOW);
    const count = async () => (await pool.query('SELECT count(*)::int AS n FROM events')).rows[0].n;
    const before = await count();
    await seedDemoData(pool, testConfig, NOW);
    expect(await count()).toBe(before);
  });
});
