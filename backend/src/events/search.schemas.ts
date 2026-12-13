import { z } from 'zod';
import { categorySchema } from './event.schemas.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** An HTML form sends an untouched filter as "", which means "no filter". */
const optionalFilter = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema.optional());

const textFilter = optionalFilter(
  z.string('Must be text.').trim().max(200, 'Search text is too long.'),
);

const priceFilter = optionalFilter(
  z.coerce.number('Price must be a number.').min(0, 'Price cannot be negative.'),
);

/** Accepts an exact instant, or a plain date that stands for that whole UTC day. */
const dateFilter = (edge: 'startOfDay' | 'endOfDay') =>
  optionalFilter(
    z
      .union([z.iso.date(), z.iso.datetime({ offset: true })], 'Must be a valid ISO 8601 date.')
      .transform((value) => {
        const isPlainDate = !value.includes('T');
        const start = new Date(value).getTime();
        return new Date(isPlainDate && edge === 'endOfDay' ? start + DAY_MS - 1 : start);
      }),
  );

export const searchEventsSchema = z
  .object({
    name: textFilter,
    venue: textFilter,
    category: optionalFilter(categorySchema),
    dateFrom: dateFilter('startOfDay'),
    dateTo: dateFilter('endOfDay'),
    minPrice: priceFilter,
    maxPrice: priceFilter,
  })
  .refine(({ dateFrom, dateTo }) => !dateFrom || !dateTo || dateFrom <= dateTo, {
    path: ['dateTo'],
    error: 'The end date must not be before the start date.',
  })
  .refine(
    ({ minPrice, maxPrice }) =>
      minPrice === undefined || maxPrice === undefined || minPrice <= maxPrice,
    { path: ['maxPrice'], error: 'The maximum price must not be below the minimum price.' },
  );

export const eventPeriodSchema = z.object({
  when: z.enum(['upcoming', 'past'], 'Must be "upcoming" or "past".').default('upcoming'),
});

export type EventPeriod = z.output<typeof eventPeriodSchema>['when'];
export type EventFilters = z.output<typeof searchEventsSchema>;
