import { QRCodeSVG } from 'qrcode.react';
import type { Booking } from '../api/types';
import { useSession } from '../auth/session';
import { formatCategory, formatDateTime } from '../lib/format';
import { BookingDetails } from './BookingDetails';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface TicketDialogProps {
  booking: Booking;
  cancelledLabel: string;
  onClose: () => void;
}

/** The full ticket. Its QR code holds the ticket code, which admins look up at the door. */
export function TicketDialog({ booking, cancelledLabel, onClose }: TicketDialogProps) {
  const { user } = useSession();
  const { event, ticketCode } = booking;
  return (
    <Dialog title={event.name} onClose={onClose}>
      <p className="mt-1 text-ink-soft">
        {event.venue} <span aria-hidden="true">/</span> {formatCategory(event.category)}
      </p>
      <p className="font-semibold">{formatDateTime(event.startsAt)}</p>

      <div className="my-5 border-y-2 border-dashed border-line py-5 text-center">
        {booking.status === 'cancelled' ? (
          <p className="font-semibold text-danger">
            This ticket is cancelled and can no longer be used.
          </p>
        ) : (
          <>
            <QRCodeSVG
              value={ticketCode}
              title={`QR code for ${ticketCode}`}
              size={192}
              level="M"
              marginSize={4}
              className="mx-auto"
            />
            <p className="text-sm text-ink-soft">Show this code at the entrance.</p>
          </>
        )}
      </div>

      <p className="font-semibold">{user?.name}</p>
      <p className="mb-3 break-words text-ink-soft">{user?.email}</p>
      <BookingDetails booking={booking} cancelledLabel={cancelledLabel} />
      <div className="mt-5 flex justify-end">
        <Button variant="secondary" onClick={onClose}>
          Close
        </Button>
      </div>
    </Dialog>
  );
}
