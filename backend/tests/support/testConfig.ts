import 'dotenv/config';
import type { Config } from '../../src/config.js';

export const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ??
  'postgres://postgres:postgres@localhost:5432/event_booking_test';

// The suite wipes its database, so refuse to run against anything else.
if (!new URL(testDatabaseUrl).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must name a database ending in "_test".');
}

export const testConfig: Config = {
  port: 0,
  databaseUrl: testDatabaseUrl,
  jwtSecret: 'test-secret-that-is-long-enough-for-hs256',
  jwtExpiresInSeconds: 3600,
  bcryptRounds: 4, // the cheapest cost bcrypt allows, to keep tests fast
  corsOrigins: ['http://localhost:5173'],
};
