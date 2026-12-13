import { type FormEvent, useState } from 'react';
import type { TicketEvent } from '../api/types';
import { useSession } from '../auth/session';
import { formatDateTime, formatPrice, pluralize } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { useToast } from './Toast';

interface BookDialogProps {
  event: TicketEvent;
  onClose: () => void;
}

export function BookDialog({ event, onClose }: BookDialogProps) {
  const { api } = useSession();
  const showToast = useToast();
  const [value, setValue] = useState('1');
  const tickets = Number(value);
  const valid = Number.isInteger(tickets) && tickets >= 1 && tickets <= event.seatsAvailable;

  const { submit, submitting, message } = useSubmit(async () => {
    const booking = await api.book(event.id, tickets);
    showToast(
      `Booked ${pluralize(booking.tickets, 'ticket')} for ${event.name}. Ticket code: ${booking.ticketCode}`,
    );
    onClose();
  });

  const step = (change: number) => {
    const next = (Math.trunc(tickets) || 0) + change;
    setValue(String(Math.min(Math.max(next, 1), event.seatsAvailable)));
  };

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    if (valid) void submit();
  }

  return (
    <Dialog title={event.name} onClose={onClose}>
      <p className="mt-1 text-ink-soft">
        {event.venue}, {formatDateTime(event.startsAt)}
      </p>
      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label htmlFor="tickets" className="font-medium">
            Tickets
          </label>
          <div className="mt-2 flex items-center gap-2">
            <Button
              variant="secondary"
              aria-label="One fewer ticket"
              disabled={tickets <= 1}
              onClick={() => step(-1)}
            >
              −
            </Button>
            <input
              id="tickets"
              type="number"
              inputMode="numeric"
              min={1}
              max={event.seatsAvailable}
              value={value}
              onChange={(change) => setValue(change.target.value)}
              aria-invalid={!valid}
              aria-describedby="tickets-hint"
              className="h-11 w-20 rounded-lg border border-line text-center text-lg font-semibold aria-invalid:border-danger"
            />
            <Button
              variant="secondary"
              aria-label="One more ticket"
              disabled={tickets >= event.seatsAvailable}
              onClick={() => step(1)}
            >
              +
            </Button>
          </div>
          <p id="tickets-hint" className={`mt-2 text-sm ${valid ? 'text-ink-soft' : 'text-danger'}`}>
            Enter a whole number from 1 to {event.seatsAvailable.toLocaleString('en-IN')}.
          </p>
        </div>

        <div className="flex items-baseline justify-between border-t-2 border-dashed border-line pt-4">
          <span className="text-ink-soft">Total</span>
          <span className="font-display text-3xl font-extrabold">
            {valid ? formatPrice(event.price * tickets) : '–'}
          </span>
        </div>

        {message && <Alert>{message}</Alert>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={!valid || submitting}>
            {valid ? `Book ${pluralize(tickets, 'ticket')}` : 'Book tickets'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
