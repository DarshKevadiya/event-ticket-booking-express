// Runs the Express API as a Vercel function. The build step has already applied the
// database migrations, so unlike backend/src/server.ts this only has to create the app.
import { createApp } from '../backend/dist/app.js';
import { loadConfig } from '../backend/dist/config.js';
import { createPool } from '../backend/dist/db/database.js';

const config = loadConfig(process.env);

export default createApp({
  pool: createPool(config.databaseUrl),
  config,
  now: () => new Date(),
});
