import { Router } from 'express';
import { currentUser } from '../auth/auth.middleware.js';
import { parseId, validate } from '../shared/validation.js';
import { bookTicketsSchema } from './booking.schemas.js';
import type { BookingService } from './booking.service.js';

/** Mounted under /api/events. */
export function eventBookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.post('/:id/book', async (req, res) => {
    const eventId = parseId(req.params.id, 'Event');
    const { tickets } = validate(bookTicketsSchema, req.body);
    const booking = await bookings.book(currentUser(req).id, eventId, tickets);
    res.status(201).json({ booking });
  });

  return router;
}

/** Mounted under /api/bookings. */
export function bookingRoutes(bookings: BookingService): Router {
  const router = Router();

  router.get('/me', async (req, res) => {
    res.json({ bookings: await bookings.listForUser(currentUser(req).id) });
  });

  router.post('/:id/cancel', async (req, res) => {
    const bookingId = parseId(req.params.id, 'Booking');
    res.json({ booking: await bookings.cancel(currentUser(req).id, bookingId) });
  });

  return router;
}
