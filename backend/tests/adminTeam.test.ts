import { beforeEach, describe, expect, it } from 'vitest';
import { setupTestApp } from './support/testApp.js';
import { registerAdmin, registerUser, type TestUser } from './support/users.js';

const { api, pool } = setupTestApp();
const PATH = '/api/admin/admins';
const UNKNOWN_ID = '00000000-0000-4000-8000-000000000000';
let admin: TestUser;
let user: TestUser;

beforeEach(async () => {
  admin = await registerAdmin(api, pool);
  user = await registerUser(api);
});

const add = (email: unknown, as = admin) => api.post(PATH).set(as.auth).send({ email });
const remove = (id: string, as = admin) => api.delete(`${PATH}/${id}`).set(as.auth);
const list = async (as = admin) => (await api.get(PATH).set(as.auth)).body.admins;

describe('managing admins', () => {
  it('lists admins only, without their passwords', async () => {
    expect(await list()).toEqual([
      { id: admin.id, name: 'Admin', email: 'admin@example.com', role: 'admin' },
    ]);
  });

  it('gives a registered user admin access straight away', async () => {
    const res = await add(' Asha@Example.com ');
    expect(res.status).toBe(201);
    expect(res.body.admin).toMatchObject({ id: user.id, role: 'admin' });
    expect(await list(user)).toHaveLength(2);
  });

  it('explains why someone cannot be added', async () => {
    expect((await add('not-an-email')).body.error.fields).toHaveProperty('email');
    const unknown = await add('nobody@example.com');
    expect(unknown.status).toBe(404);
    expect(unknown.body.error.message).toMatch(/register/);
    expect((await add('admin@example.com')).body.error.code).toBe('ALREADY_ADMIN');
  });

  it('removes admin access straight away and keeps the account', async () => {
    await add('asha@example.com');
    expect((await remove(user.id)).status).toBe(204);
    expect((await api.get(PATH).set(user.auth)).status).toBe(403);
    expect((await api.get('/api/events').set(user.auth)).status).toBe(200);
  });

  it('does not let admins remove themselves', async () => {
    const res = await remove(admin.id);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CANNOT_REMOVE_SELF');
  });

  it('always leaves an admin when two remove each other at the same moment', async () => {
    await add('asha@example.com');
    await Promise.all([remove(user.id), remove(admin.id, user)]);
    const { rows } = await pool.query(`SELECT count(*)::int AS n FROM users WHERE role = 'admin'`);
    expect(rows[0].n).toBe(1);
  });

  it('answers 404 for someone who is not an admin', async () => {
    expect((await remove(user.id)).status).toBe(404);
    expect((await remove(UNKNOWN_ID)).status).toBe(404);
  });

  it('keeps regular users out', async () => {
    expect((await add('asha@example.com', user)).status).toBe(403);
    expect((await remove(admin.id, user)).status).toBe(403);
  });
});
