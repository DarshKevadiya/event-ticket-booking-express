import { createPool } from '../../src/db/database.js';
import { ensureDatabase, migrate } from '../../src/db/migrate.js';
import { testDatabaseUrl } from './testConfig.js';

/** Rebuilds the test database from the migrations once per test run. */
export default async function setup(): Promise<void> {
  await ensureDatabase(testDatabaseUrl);
  const pool = createPool(testDatabaseUrl);
  await pool.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');
  await migrate(pool);
  await pool.end();
}
