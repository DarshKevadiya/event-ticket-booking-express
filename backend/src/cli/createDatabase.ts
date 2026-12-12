import 'dotenv/config';
import { loadConfig } from '../config.js';
import { ensureDatabase } from '../db/migrate.js';

await ensureDatabase(loadConfig(process.env).databaseUrl);
console.log('Database is ready.');
