import { describe, expect, it } from 'vitest';
import { setupTestApp } from './support/testApp.js';
import { PASSWORD, registerUser } from './support/users.js';

const { api, pool } = setupTestApp();
const validUser = { name: 'Asha', email: 'asha@example.com', password: PASSWORD };

describe('POST /api/auth/register', () => {
  it('creates a regular user and returns a token', async () => {
    const res = await api.post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toEqual({
      id: expect.any(String),
      name: 'Asha',
      email: 'asha@example.com',
      role: 'user',
    });
  });

  it('stores the password only as a hash', async () => {
    await api.post('/api/auth/register').send(validUser);
    const { rows } = await pool.query('SELECT password_hash FROM users');
    expect(rows[0].password_hash).toMatch(/^\$2/);
    expect(rows[0].password_hash).not.toContain(PASSWORD);
  });

  it('ignores an attempt to register as an admin', async () => {
    const res = await api.post('/api/auth/register').send({ ...validUser, role: 'admin' });
    expect(res.body.user.role).toBe('user');
  });

  it('rejects an email that is already registered, whatever its case', async () => {
    await api.post('/api/auth/register').send(validUser);
    const res = await api
      .post('/api/auth/register')
      .send({ ...validUser, email: 'ASHA@example.com' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it.each([
    ['name', { name: '   ' }],
    ['email', { email: 'not-an-email' }],
    ['password', { password: 'short' }],
    ['password', { password: 'é'.repeat(40) }], // 80 bytes; bcrypt only reads 72
    ['password', { password: undefined }],
  ])('rejects an invalid %s: %j', async (field, override) => {
    const res = await api.post('/api/auth/register').send({ ...validUser, ...override });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.fields).toHaveProperty(field);
  });

  it('rejects a request without a body', async () => {
    const res = await api.post('/api/auth/register');
    expect(res.status).toBe(400);
  });
});

describe('POST /api/auth/login', () => {
  it('returns a token for the right credentials', async () => {
    await registerUser(api);
    const res = await api
      .post('/api/auth/login')
      .send({ email: ' Asha@Example.com ', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('asha@example.com');
  });

  it('gives the same answer for a wrong password and an unknown email', async () => {
    await registerUser(api);
    const wrongPassword = await api
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });
    const unknownEmail = await api
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: PASSWORD });
    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(unknownEmail.body).toEqual(wrongPassword.body);
  });
});
