import type pg from 'pg';
import type TestAgent from 'supertest/lib/agent.js';

export const PASSWORD = 'correct-horse-1';

export interface TestUser {
  id: string;
  /** Pass to supertest's `.set()` to act as this user. */
  auth: { Authorization: string };
}

/** Registers a user through the public API and returns their credentials. */
export async function registerUser(api: TestAgent, name = 'Asha'): Promise<TestUser> {
  const res = await api
    .post('/api/auth/register')
    .send({ name, email: `${name.toLowerCase()}@example.com`, password: PASSWORD });
  if (res.status !== 201) throw new Error(`register failed: ${JSON.stringify(res.body)}`);
  return { id: res.body.user.id, auth: { Authorization: `Bearer ${res.body.token}` } };
}

/** The API cannot create admins on purpose, so tests promote a user in the database. */
export async function registerAdmin(api: TestAgent, pool: pg.Pool): Promise<TestUser> {
  const admin = await registerUser(api, 'Admin');
  await pool.query(`UPDATE users SET role = 'admin' WHERE id = $1`, [admin.id]);
  return admin;
}
