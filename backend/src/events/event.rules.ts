import { conflict } from '../shared/errors.js';

/** A cancelled event cannot be booked, changed or cancelled again. */
export function assertNotCancelled(event: { cancelledAt: Date | null }): void {
  if (event.cancelledAt) throw conflict('EVENT_CANCELLED', 'This event has been cancelled.');
}
