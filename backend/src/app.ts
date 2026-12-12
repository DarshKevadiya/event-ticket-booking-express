import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type pg from 'pg';
import { authRoutes } from './auth/auth.routes.js';
import { AuthService } from './auth/auth.service.js';
import type { Config } from './config.js';
import { errorHandler, unknownRouteHandler } from './shared/errorHandler.js';

export interface AppDependencies {
  pool: pg.Pool;
  config: Config;
  /** Current time. Injected so tests can control "has this event started?". */
  now: () => Date;
}

/** Wires the application together. Does not listen, so tests can use it directly. */
export function createApp({ pool, config }: AppDependencies): Express {
  const app = express();
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigins }));
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  const auth = new AuthService(pool, config);
  app.use('/api/auth', authRoutes(auth));

  app.use(unknownRouteHandler);
  app.use(errorHandler);
  return app;
}
