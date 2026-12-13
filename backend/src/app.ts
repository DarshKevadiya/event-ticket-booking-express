import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type pg from 'pg';
import { adminRoutes } from './admin/admin.routes.js';
import { readSummary } from './admin/summary.repository.js';
import { TeamService } from './admin/team.service.js';
import { authRoutes } from './auth/auth.routes.js';
import { requireAdmin, requireAuth } from './auth/auth.middleware.js';
import { AuthService } from './auth/auth.service.js';
import { bookingRoutes, eventBookingRoutes } from './bookings/booking.routes.js';
import { BookingService } from './bookings/booking.service.js';
import type { Config } from './config.js';
import { eventRoutes } from './events/event.routes.js';
import { EventService } from './events/event.service.js';
import { errorHandler, unknownRouteHandler } from './shared/errorHandler.js';

export interface AppDependencies {
  pool: pg.Pool;
  config: Config;
  /** Current time. Injected so tests can control "has this event started?". */
  now: () => Date;
}

/** Wires the application together. Does not listen, so tests can use it directly. */
export function createApp({ pool, config, now }: AppDependencies): Express {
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

  const events = new EventService(pool, now);
  const bookings = new BookingService(pool, now);
  app.use('/api/events', requireAuth(auth), eventRoutes(events), eventBookingRoutes(bookings));
  app.use('/api/bookings', requireAuth(auth), bookingRoutes(bookings));
  app.use(
    '/api/admin',
    requireAuth(auth),
    requireAdmin,
    adminRoutes({
      events,
      bookings,
      team: new TeamService(pool),
      readSummary: () => readSummary(pool, now()),
    }),
  );

  app.use(unknownRouteHandler);
  app.use(errorHandler);
  return app;
}
