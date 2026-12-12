import 'dotenv/config';
import { loadConfig } from '../config.js';
import { createPool } from '../db/database.js';
import { migrate } from '../db/migrate.js';
import { DEMO_ADMIN, DEMO_USER, seedDemoData } from '../db/seed.js';

const config = loadConfig(process.env);
const pool = createPool(config.databaseUrl);
await migrate(pool);
await seedDemoData(pool, config, new Date());
await pool.end();
console.log('Demo data is ready. Log in as:');
for (const { email, password } of [DEMO_ADMIN, DEMO_USER]) console.log(`  ${email} / ${password}`);
