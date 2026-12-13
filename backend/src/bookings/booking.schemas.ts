import { z } from 'zod';

export const bookingStatusSchema = z.object({
  status: z.enum(['confirmed', 'cancelled'], 'Must be "confirmed" or "cancelled".'),
});

export const bookTicketsSchema = z.object({
  tickets: z
    .int('Tickets must be a whole number.')
    .min(1, 'Book at least 1 ticket.'),
});
