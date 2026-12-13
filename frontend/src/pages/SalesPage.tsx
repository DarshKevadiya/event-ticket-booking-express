import { useCallback, useState } from 'react';
import type { AdminBooking } from '../api/types';
import { useSession } from '../auth/session';
import { AdminBookingCard } from '../components/AdminBookingCard';
import { InputField } from '../components/Field';
import { LoadState } from '../components/LoadState';
import { SummaryStrip } from '../components/SummaryStrip';
import { useLoad } from '../lib/hooks';

/** Each report lists the bookings that add up to one of the totals. */
const REPORTS = {
  sold: {
    title: 'Tickets sold',
    intro: 'Every confirmed booking and who made it.',
    empty: 'No tickets have been sold yet.',
    status: 'confirmed',
    includes: () => true,
  },
  revenue: {
    title: 'Revenue',
    intro: 'Every payment for a confirmed booking. Free bookings are left out.',
    empty: 'No payments yet.',
    status: 'confirmed',
    includes: (booking: AdminBooking) => booking.paymentId !== null,
  },
  refunds: {
    title: 'Cancelled and refunded',
    intro: 'Every cancelled booking, who made it, and the refund to their payment ID.',
    empty: 'No bookings have been cancelled.',
    status: 'cancelled',
    includes: () => true,
  },
} as const;

export function SalesPage({ report }: { report: keyof typeof REPORTS }) {
  const { title, intro, empty, status, includes } = REPORTS[report];
  const { api } = useSession();
  const loadBookings = useCallback(() => api.bookingsByStatus(status), [api, status]);
  const { data, error, reload } = useLoad(loadBookings);
  const { data: summary, reload: reloadSummary } = useLoad(api.summary);
  const [search, setSearch] = useState('');

  const bookings = data?.filter(includes);
  const matches = bookings?.filter((booking) => matchesSearch(booking, search));

  function handleCancelled() {
    reload();
    reloadSummary();
  }

  return (
    <>
      <SummaryStrip summary={summary} />
      <h1 className="text-4xl font-extrabold sm:text-5xl">{title}</h1>
      <p className="mt-2 mb-6 text-ink-soft">{intro}</p>
      {error || !bookings || !matches ? (
        <LoadState error={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">{empty}</p>
      ) : (
        <>
          <InputField
            label="Search by customer, event or ID"
            type="search"
            className="mb-6 max-w-sm"
            value={search}
            onChange={(change) => setSearch(change.target.value)}
          />
          {matches.length === 0 && (
            <p className="py-6 text-lg text-ink-soft">No bookings match this search.</p>
          )}
          <ul className="space-y-3">
            {matches.map((booking) => (
              <li key={booking.id}>
                <AdminBookingCard booking={booking} showEvent onCancelled={handleCancelled} />
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  );
}

function matchesSearch(booking: AdminBooking, search: string): boolean {
  const { customer, event, ticketCode, paymentId, refundId } = booking;
  const text = [customer.name, customer.email, event.name, event.code, ticketCode, paymentId, refundId];
  return text.join('\n').toLowerCase().includes(search.trim().toLowerCase());
}
