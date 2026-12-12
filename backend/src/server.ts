import 'dotenv/config';
import { createApp } from './app.js';
import { loadConfig } from './config.js';
import { createPool } from './db/database.js';
import { migrate } from './db/migrate.js';

const config = loadConfig(process.env);
const pool = createPool(config.databaseUrl);
await migrate(pool);

createApp({ pool, config, now: () => new Date() }).listen(config.port, () => {
  console.log(`API listening on http://localhost:${config.port}`);
});
