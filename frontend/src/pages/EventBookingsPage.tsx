import { useCallback } from 'react';
import { Link, useParams } from 'react-router';
import { useSession } from '../auth/session';
import { AdminBookingCard } from '../components/AdminBookingCard';
import { LoadState } from '../components/LoadState';
import { formatDateTime, formatMoney, pluralize } from '../lib/format';
import { useLoad } from '../lib/hooks';

export function EventBookingsPage() {
  const { api } = useSession();
  const id = useParams().id!;
  const loadBookings = useCallback(() => api.eventBookings(id), [api, id]);
  const { data, error, reload } = useLoad(loadBookings);

  if (error || !data) return <LoadState error={error} onRetry={reload} />;
  const { event, bookings } = data;
  return (
    <>
      <Link to="/admin" className="font-semibold underline">
        All events
      </Link>
      <h1 className="mt-3 text-4xl font-extrabold text-balance sm:text-5xl">{event.name}</h1>
      <p className="mt-2 text-ink-soft">
        {event.venue}, {formatDateTime(event.startsAt)}
      </p>
      <p className="mt-1 mb-6 font-semibold">
        {pluralize(event.ticketsSold, 'ticket')} sold for {formatMoney(event.revenue)}
        {event.cancelledAt && <span className="text-danger">, event cancelled</span>}
      </p>
      {bookings.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">Nobody has booked this event yet.</p>
      ) : (
        <ul className="space-y-3">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <AdminBookingCard booking={booking} onCancelled={reload} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
