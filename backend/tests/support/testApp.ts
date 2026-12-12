import { afterAll, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from '../../src/app.js';
import { createPool } from '../../src/db/database.js';
import { testConfig } from './testConfig.js';

/** The moment every test starts at. Tests move time with `setNow`. */
export const NOW = new Date('2030-06-01T12:00:00.000Z');

/** Starts the app on the test database, with empty tables before every test. */
export function setupTestApp() {
  const pool = createPool(testConfig.databaseUrl);
  let now = NOW;
  const app = createApp({ pool, config: testConfig, now: () => now });

  beforeEach(async () => {
    now = NOW;
    await pool.query('TRUNCATE users CASCADE');
  });
  afterAll(() => pool.end());

  return { pool, api: request(app), setNow: (date: Date) => void (now = date) };
}
