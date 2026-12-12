import { describe, expect, it } from 'vitest';
import { loadConfig } from '../src/config.js';
import { migrate } from '../src/db/migrate.js';
import { setupTestApp } from './support/testApp.js';

const { api, pool } = setupTestApp();

describe('application shell', () => {
  it('reports healthy when the database answers', async () => {
    const res = await api.get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('answers unknown routes with a JSON 404', async () => {
    const res = await api.get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });

  it('answers malformed JSON with a 400', async () => {
    const res = await api.post('/api/health').type('json').send('{"broken":');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });

  it('does not re-run migrations that were already applied', async () => {
    expect(await migrate(pool)).toEqual([]);
  });
});

describe('loadConfig', () => {
  const env = { DATABASE_URL: 'postgres://localhost/x', JWT_SECRET: 'x'.repeat(32) };

  it('applies defaults and splits the CORS origins', () => {
    const config = loadConfig({ ...env, CORS_ORIGINS: 'http://a.test, http://b.test' });
    expect(config.port).toBe(4000);
    expect(config.corsOrigins).toEqual(['http://a.test', 'http://b.test']);
  });

  it('refuses to start with a short JWT secret', () => {
    expect(() => loadConfig({ ...env, JWT_SECRET: 'short' })).toThrow(/32 characters/);
  });
});
