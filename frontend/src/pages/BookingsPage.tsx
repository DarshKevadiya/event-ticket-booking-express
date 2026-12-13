import { useState } from 'react';
import { Link } from 'react-router';
import type { Booking } from '../api/types';
import { useSession } from '../auth/session';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadState } from '../components/LoadState';
import { TicketCard } from '../components/TicketCard';
import { useToast } from '../components/Toast';
import { canCancel } from '../lib/availability';
import { formatDateTime, formatMonth, formatPrice, pluralize } from '../lib/format';
import { useLoad, useNow } from '../lib/hooks';

export function BookingsPage() {
  const { api } = useSession();
  const now = useNow();
  const showToast = useToast();
  const { data: bookings, error, reload } = useLoad(api.myBookings);
  const [cancelling, setCancelling] = useState<Booking | null>(null);

  async function cancel(booking: Booking) {
    await api.cancelBooking(booking.id);
    showToast(`Your booking for ${booking.event.name} is cancelled.`);
    setCancelling(null);
    reload();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <h1 className="mb-6 text-4xl font-extrabold sm:text-5xl">My bookings</h1>
      {error || !bookings ? (
        <LoadState error={error} onRetry={reload} />
      ) : bookings.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">
          You have not booked anything yet.{' '}
          <Link to="/" className="font-semibold text-ink underline">
            Browse events
          </Link>
        </p>
      ) : (
        <ul className="space-y-3">
          {bookings.map((booking) => (
            <li key={booking.id}>
              <TicketCard
                event={booking.event}
                month={formatMonth(booking.event.startsAt)}
                muted={booking.status === 'cancelled'}
                details={<BookingDetails booking={booking} />}
                actions={
                  canCancel(booking, now) && (
                    <Button variant="quietDanger" onClick={() => setCancelling(booking)}>
                      Cancel booking
                    </Button>
                  )
                }
              />
            </li>
          ))}
        </ul>
      )}
      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Cancel booking"
          onConfirm={() => cancel(cancelling)}
          onClose={() => setCancelling(null)}
        >
          You will give up {pluralize(cancelling.tickets, 'ticket')} for {cancelling.event.name}. This
          cannot be undone.
        </ConfirmDialog>
      )}
    </main>
  );
}

function BookingDetails({ booking }: { booking: Booking }) {
  const cancelled = booking.status === 'cancelled';
  return (
    <>
      <p className="flex flex-wrap gap-x-4">
        <span className="font-semibold">{pluralize(booking.tickets, 'ticket')}</span>
        <span className="font-semibold">{formatPrice(booking.totalPrice)}</span>
        <span className={`font-semibold ${cancelled ? 'text-danger' : 'text-sports'}`}>
          {cancelled ? 'Cancelled' : 'Confirmed'}
        </span>
      </p>
      <p className="mt-1 text-sm text-ink-soft">Booked {formatDateTime(booking.bookedAt)}</p>
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
        <Reference label="Ticket code" value={booking.ticketCode} />
        {booking.paymentId && <Reference label="Payment ID" value={booking.paymentId} />}
      </dl>
    </>
  );
}

function Reference({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="font-mono font-semibold select-all">{value}</dd>
    </div>
  );
}
