import 'dotenv/config';
import { loadConfig } from '../config.js';
import { createPool } from '../db/database.js';
import { migrate } from '../db/migrate.js';

const pool = createPool(loadConfig(process.env).databaseUrl);
const applied = await migrate(pool);
console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Already up to date.');
await pool.end();
