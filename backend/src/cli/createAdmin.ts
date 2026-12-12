import 'dotenv/config';
import { parseArgs } from 'node:util';
import { createOrPromoteAdmin } from '../auth/createAdmin.js';
import { loadConfig } from '../config.js';
import { createPool } from '../db/database.js';
import { migrate } from '../db/migrate.js';

// Usage: npm run admin:create -- --name "Asha" --email asha@example.com --password "..."
const { values } = parseArgs({
  options: {
    name: { type: 'string' },
    email: { type: 'string' },
    password: { type: 'string' },
  },
});

const config = loadConfig(process.env);
const pool = createPool(config.databaseUrl);
try {
  await migrate(pool);
  const outcome = await createOrPromoteAdmin(pool, config, values);
  console.log(`Admin ${outcome}: ${values.email}`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await pool.end();
}
