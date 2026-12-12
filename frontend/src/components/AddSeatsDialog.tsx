import { type FormEvent, useState } from 'react';
import type { TicketEvent } from '../api/types';
import { useSession } from '../auth/session';
import { pluralize } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { InputField } from './Field';
import { useToast } from './Toast';

interface AddSeatsDialogProps {
  event: TicketEvent;
  onClose: () => void;
}

export function AddSeatsDialog({ event, onClose }: AddSeatsDialogProps) {
  const { api } = useSession();
  const showToast = useToast();
  const [seats, setSeats] = useState('');
  const { submit, submitting, message, fields } = useSubmit(async () => {
    await api.addSeats(event.id, Number(seats));
    showToast(`Added ${pluralize(Number(seats), 'seat')} to ${event.name}.`);
    onClose();
  });

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    void submit();
  }

  return (
    <Dialog title={`Add seats to ${event.name}`} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <InputField
          label="Seats to add"
          type="number"
          min="1"
          step="1"
          required
          hint={`${pluralize(event.seatsAvailable, 'seat')} available now.`}
          error={fields.seats}
          value={seats}
          onChange={(change) => setSeats(change.target.value)}
        />
        {message && <Alert>{message}</Alert>}
        <div className="flex flex-wrap justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={submitting}>
            Add seats
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
