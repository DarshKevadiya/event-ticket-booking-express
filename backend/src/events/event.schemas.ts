import { z } from 'zod';

export const EVENT_CATEGORIES = ['concert', 'conference', 'sports', 'theatre'] as const;
export const MAX_SEATS = 1_000_000;
const MAX_PRICE = 1_000_000;

const requiredText = (label: string) =>
  z
    .string(`${label} is required.`)
    .trim()
    .min(1, `${label} is required.`)
    .max(200, `${label} must be at most 200 characters.`);

export const categorySchema = z.enum(
  EVENT_CATEGORIES,
  `Category must be one of: ${EVENT_CATEGORIES.join(', ')}.`,
);

const hasAtMostTwoDecimals = (value: number) => Number(value.toFixed(2)) === value;

export const createEventSchema = z.object({
  // Stored in upper case, so "rock-01" and "ROCK-01" count as the same code.
  code: z
    .string('Event code is required.')
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9-]{2,30}$/, 'Event code must be 2-30 letters, digits or hyphens.'),
  name: requiredText('Name'),
  venue: requiredText('Venue'),
  category: categorySchema,
  startsAt: z.iso
    .datetime({ offset: true, error: 'Start must be an ISO 8601 date and time with a time zone.' })
    .transform((value) => new Date(value)),
  price: z
    .number('Price must be a number.')
    .min(0, 'Price cannot be negative.')
    .max(MAX_PRICE, `Price must be at most ${MAX_PRICE}.`)
    .refine(hasAtMostTwoDecimals, 'Price can have at most two decimals.'),
  seatsAvailable: z
    .int('Seats must be a whole number.')
    .min(0, 'Seats cannot be negative.')
    .max(MAX_SEATS, `Seats must be at most ${MAX_SEATS}.`),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, 'Provide at least one detail to update.');

export const addSeatsSchema = z.object({
  seats: z
    .int('Seats must be a whole number.')
    .min(1, 'Add at least 1 seat.')
    .max(MAX_SEATS, `Seats must be at most ${MAX_SEATS}.`),
});

export type NewEvent = z.output<typeof createEventSchema>;
export type EventChanges = z.output<typeof updateEventSchema>;
