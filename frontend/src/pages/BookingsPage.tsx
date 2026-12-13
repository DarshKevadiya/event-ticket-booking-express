import { useState } from 'react';
import { Link } from 'react-router';
import type { Booking } from '../api/types';
import { useSession } from '../auth/session';
import { BookingDetails } from '../components/BookingDetails';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { LoadState } from '../components/LoadState';
import { TicketCard } from '../components/TicketCard';
import { TicketDialog } from '../components/TicketDialog';
import { useToast } from '../components/Toast';
import { canCancel } from '../lib/availability';
import { formatMonth, formatPrice, pluralize } from '../lib/format';
import { useLoad, useNow } from '../lib/hooks';

const cancelledLabel = (booking: Booking) =>
  booking.cancelledBy === 'admin' ? 'Cancelled by the organiser' : 'Cancelled';

export function BookingsPage() {
  const { api } = useSession();
  const now = useNow();
  const showToast = useToast();
  const { data: bookings, error, reload } = useLoad(api.myBookings);
  const [viewing, setViewing] = useState<Booking | null>(null);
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
                details={
                  <BookingDetails
                    booking={booking}
                    cancelledLabel={cancelledLabel(booking)}
                  />
                }
                actions={
                  <>
                    <Button variant="secondary" onClick={() => setViewing(booking)}>
                      View ticket
                    </Button>
                    {canCancel(booking, now) && (
                      <Button variant="quietDanger" onClick={() => setCancelling(booking)}>
                        Cancel booking
                      </Button>
                    )}
                  </>
                }
              />
            </li>
          ))}
        </ul>
      )}
      {viewing && (
        <TicketDialog
          booking={viewing}
          cancelledLabel={cancelledLabel(viewing)}
          onClose={() => setViewing(null)}
        />
      )}
      {cancelling && (
        <ConfirmDialog
          title="Cancel this booking?"
          confirmLabel="Cancel booking"
          onConfirm={() => cancel(cancelling)}
          onClose={() => setCancelling(null)}
        >
          You will give up {pluralize(cancelling.tickets, 'ticket')} for {cancelling.event.name}
          {cancelling.totalPrice > 0 && ` and get ${formatPrice(cancelling.totalPrice)} back`}. This
          cannot be undone.
        </ConfirmDialog>
      )}
    </main>
  );
}
