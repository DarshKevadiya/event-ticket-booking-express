import { describe, expect, it } from 'vitest';
import { bookingState, canCancel } from '../src/lib/availability';
import { formatPrice, fromLocalInput, toLocalInput } from '../src/lib/format';

const now = new Date('2030-06-01T12:00:00Z');
const event = { startsAt: '2030-06-01T12:00:01Z', seatsAvailable: 5 };

describe('bookingState', () => {
  it('is open for an upcoming event with seats', () => {
    expect(bookingState(event, now)).toBe('open');
  });
  it('is soldOut without seats', () => {
    expect(bookingState({ ...event, seatsAvailable: 0 }, now)).toBe('soldOut');
  });
  it('is started from the exact start time, even when sold out', () => {
    const started = { startsAt: now.toISOString(), seatsAvailable: 0 };
    expect(bookingState(started, now)).toBe('started');
  });
});

describe('canCancel', () => {
  it('allows only confirmed bookings of events that have not started', () => {
    const upcoming = { startsAt: event.startsAt };
    expect(canCancel({ status: 'confirmed', event: upcoming }, now)).toBe(true);
    expect(canCancel({ status: 'cancelled', event: upcoming }, now)).toBe(false);
    const started = { startsAt: now.toISOString() };
    expect(canCancel({ status: 'confirmed', event: started }, now)).toBe(false);
  });
});

describe('formatting', () => {
  it('shows rupees, with paise only when there are any', () => {
    expect(formatPrice(125000)).toBe('₹1,25,000');
    expect(formatPrice(499.5)).toBe('₹499.50');
    expect(formatPrice(0)).toBe('Free');
  });
  it('round-trips between an ISO instant and a datetime-local value', () => {
    const iso = '2030-07-01T18:30:00.000Z';
    expect(toLocalInput(iso)).toMatch(/^2030-07-0\dT\d\d:\d\d$/);
    expect(fromLocalInput(toLocalInput(iso))).toBe(iso);
  });
});
