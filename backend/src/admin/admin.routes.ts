import { Router } from 'express';
import type { BookingService } from '../bookings/booking.service.js';
import { parseId } from '../shared/validation.js';

/** Mounted under /api/admin, where every route already requires an admin. */
export function adminRoutes({ bookings }: { bookings: BookingService }): Router {
  const router = Router();

  router.get('/events/:id/bookings', async (req, res) => {
    res.json(await bookings.listForEvent(parseId(req.params.id, 'Event')));
  });

  router.get('/bookings/by-code/:ticketCode', async (req, res) => {
    res.json({ booking: await bookings.findByTicketCode(req.params.ticketCode) });
  });

  router.post('/bookings/:id/cancel', async (req, res) => {
    res.json({ booking: await bookings.cancelAsAdmin(parseId(req.params.id, 'Booking')) });
  });

  return router;
}
