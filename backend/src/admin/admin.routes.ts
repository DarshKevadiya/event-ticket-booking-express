import { Router } from 'express';
import { z } from 'zod';
import { currentUser } from '../auth/auth.middleware.js';
import { emailSchema } from '../auth/auth.schemas.js';
import { bookingStatusSchema } from '../bookings/booking.schemas.js';
import type { BookingService } from '../bookings/booking.service.js';
import type { EventService } from '../events/event.service.js';
import { eventPeriodSchema, searchEventsSchema } from '../events/search.schemas.js';
import { parseId, validate } from '../shared/validation.js';
import type { Summary } from './summary.repository.js';
import type { TeamService } from './team.service.js';

const addAdminSchema = z.object({ email: emailSchema });

interface AdminRouteDependencies {
  events: EventService;
  bookings: BookingService;
  team: TeamService;
  readSummary: () => Promise<Summary>;
}

/** Mounted under /api/admin, where every route already requires an admin. */
export function adminRoutes({ events, bookings, team, readSummary }: AdminRouteDependencies): Router {
  const router = Router();

  router.get('/summary', async (_req, res) => {
    res.json({ summary: await readSummary() });
  });

  router.get('/events', async (req, res) => {
    const { when } = validate(eventPeriodSchema, req.query);
    const filters = validate(searchEventsSchema, req.query);
    res.json({ events: await events.listForAdmin(when, filters) });
  });

  router.get('/events/:id/bookings', async (req, res) => {
    res.json(await bookings.listForEvent(parseId(req.params.id, 'Event')));
  });

  router.get('/bookings', async (req, res) => {
    const { status } = validate(bookingStatusSchema, req.query);
    res.json({ bookings: await bookings.listByStatus(status) });
  });

  router.get('/bookings/by-code/:ticketCode', async (req, res) => {
    res.json({ booking: await bookings.findByTicketCode(req.params.ticketCode) });
  });

  router.post('/bookings/:id/cancel', async (req, res) => {
    res.json({ booking: await bookings.cancelAsAdmin(parseId(req.params.id, 'Booking')) });
  });

  router.get('/admins', async (_req, res) => {
    res.json({ admins: await team.list() });
  });

  router.post('/admins', async (req, res) => {
    const { email } = validate(addAdminSchema, req.body);
    res.status(201).json({ admin: await team.add(email) });
  });

  router.delete('/admins/:id', async (req, res) => {
    await team.remove(currentUser(req).id, parseId(req.params.id, 'Admin'));
    res.status(204).end();
  });

  return router;
}
