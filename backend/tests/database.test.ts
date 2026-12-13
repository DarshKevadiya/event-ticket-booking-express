import { afterEach, expect, it, vi } from 'vitest';
import { createPool } from '../src/db/database.js';
import { testConfig } from './support/testConfig.js';

const pool = createPool(testConfig.databaseUrl);
afterEach(async () => {
  vi.restoreAllMocks();
  await pool.end();
});

it('survives the database closing an idle connection', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {});
  // What pg does when the server drops a connection. Unhandled, it would end the process.
  expect(() => pool.emit('error', new Error('terminated'), undefined as never)).not.toThrow();
  expect(log).toHaveBeenCalledOnce();
  expect((await pool.query('SELECT 1 AS ok')).rows).toEqual([{ ok: 1 }]);
});
