import type { Booking } from '../api/types';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';

interface BookingDetailsProps {
  booking: Booking;
  /** Status shown for a cancelled booking. */
  cancelledLabel?: string;
}

/** What was booked, its status, and the references for the ticket, payment and refund. */
export function BookingDetails({ booking, cancelledLabel = 'Cancelled' }: BookingDetailsProps) {
  const cancelled = booking.status === 'cancelled';
  return (
    <>
      <p className="flex flex-wrap gap-x-4">
        <span className="font-semibold">{pluralize(booking.tickets, 'ticket')}</span>
        <span className="font-semibold">{formatPrice(booking.totalPrice)}</span>
        <span className={`font-semibold ${cancelled ? 'text-danger' : 'text-sports'}`}>
          {cancelled ? cancelledLabel : 'Confirmed'}
        </span>
      </p>
      <p className="mt-1 text-sm text-ink-soft">Booked {formatDateTime(booking.bookedAt)}</p>
      {booking.cancelledAt && (
        <p className="mt-1 text-sm text-ink-soft">Cancelled {formatDateTime(booking.cancelledAt)}</p>
      )}
      {booking.refundId && (
        <p className="mt-1 text-sm">
          {formatPrice(booking.totalPrice)} refunded to {booking.paymentId}
        </p>
      )}
      <dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2">
        <Reference label="Ticket code" value={booking.ticketCode} />
        {booking.paymentId && <Reference label="Payment ID" value={booking.paymentId} />}
        {booking.refundId && <Reference label="Refund ID" value={booking.refundId} />}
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
