import { useId, useState } from 'react';
import type { AdminBooking } from '../api/types';
import { useSession } from '../auth/session';
import { canCancel } from '../lib/availability';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { useNow } from '../lib/hooks';
import { BookingDetails } from './BookingDetails';
import { Button } from './Button';
import { ConfirmDialog } from './ConfirmDialog';
import { useToast } from './Toast';

interface AdminBookingCardProps {
  booking: AdminBooking;
  /** For pages where it is not clear which event the booking is for. */
  showEvent?: boolean;
  onCancelled: (booking: AdminBooking) => void;
}

/** A booking with the person who made it, which an admin can cancel and refund. */
export function AdminBookingCard({ booking, showEvent, onCancelled }: AdminBookingCardProps) {
  const { api } = useSession();
  const now = useNow();
  const showToast = useToast();
  const titleId = useId();
  const [confirming, setConfirming] = useState(false);
  const { customer, tickets, totalPrice } = booking;
  const cancelLabel = totalPrice > 0 ? 'Cancel and refund' : 'Cancel booking';

  async function cancel() {
    const cancelled = await api.cancelBookingAsAdmin(booking.id);
    showToast(`Cancelled the booking of ${customer.name}.`);
    setConfirming(false);
    onCancelled(cancelled);
  }

  return (
    <article
      aria-labelledby={titleId}
      className="flex flex-col gap-4 rounded-xl bg-white p-4 sm:flex-row sm:items-center sm:px-6"
    >
      <div className="min-w-0 grow">
        <h2 id={titleId} className="text-xl font-bold">
          {customer.name}
        </h2>
        <p className="mb-2 break-words text-ink-soft">{customer.email}</p>
        {showEvent && (
          <p className="mb-2">
            <span className="font-semibold">{booking.event.name}</span>, {booking.event.venue},{' '}
            {formatDateTime(booking.event.startsAt)}
          </p>
        )}
        <BookingDetails
          booking={booking}
          cancelledLabel={`Cancelled by ${booking.cancelledBy === 'admin' ? 'an admin' : 'the customer'}`}
        />
      </div>
      {canCancel(booking, now) && (
        <Button variant="quietDanger" className="self-start sm:self-center" onClick={() => setConfirming(true)}>
          {cancelLabel}
        </Button>
      )}
      {confirming && (
        <ConfirmDialog
          title={`Cancel the booking of ${customer.name}?`}
          confirmLabel={cancelLabel}
          onConfirm={cancel}
          onClose={() => setConfirming(false)}
        >
          {customer.name} will lose {pluralize(tickets, 'ticket')} for {booking.event.name}
          {totalPrice > 0 && ` and get ${formatPrice(totalPrice)} back`}. This cannot be undone.
        </ConfirmDialog>
      )}
    </article>
  );
}
