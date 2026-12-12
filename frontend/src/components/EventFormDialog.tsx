import { type FormEvent, useState } from 'react';
import { CATEGORIES, type Category, type TicketEvent } from '../api/types';
import { useSession } from '../auth/session';
import { formatCategory, fromLocalInput, toLocalInput } from '../lib/format';
import { useSubmit } from '../lib/hooks';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { InputField, SelectField } from './Field';
import { useToast } from './Toast';

interface EventFormDialogProps {
  /** The event to edit. Leave out to add a new one. */
  event?: TicketEvent;
  onClose: () => void;
}

export function EventFormDialog({ event, onClose }: EventFormDialogProps) {
  const { api } = useSession();
  const showToast = useToast();
  const [form, setForm] = useState({
    code: event?.code ?? '',
    name: event?.name ?? '',
    venue: event?.venue ?? '',
    category: event?.category ?? CATEGORIES[0],
    startsAt: event ? toLocalInput(event.startsAt) : '',
    price: event ? String(event.price) : '',
    seatsAvailable: '',
  });

  const { submit, submitting, message, fields } = useSubmit(async () => {
    const details = {
      code: form.code,
      name: form.name,
      venue: form.venue,
      category: form.category as Category,
      startsAt: fromLocalInput(form.startsAt),
      price: Number(form.price),
    };
    if (event) {
      // Seats are left out: people may have booked since this form was opened, and an old
      // number would overwrite theirs. Admins add seats with the separate action.
      await api.updateEvent(event.id, details);
      showToast(`Saved ${form.name}.`);
    } else {
      await api.createEvent({ ...details, seatsAvailable: Number(form.seatsAvailable) });
      showToast(`Added ${form.name}.`);
    }
    onClose();
  });

  const bind = (key: keyof typeof form) => ({
    required: true,
    value: form[key],
    onChange: (change: { target: { value: string } }) =>
      setForm({ ...form, [key]: change.target.value }),
  });

  function handleSubmit(formEvent: FormEvent) {
    formEvent.preventDefault();
    void submit();
  }

  return (
    <Dialog title={event ? 'Edit event' : 'Add an event'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Name" maxLength={200} error={fields.name} {...bind('name')} />
          <InputField label="Event code" maxLength={30} error={fields.code} {...bind('code')} />
          <InputField label="Venue" maxLength={200} error={fields.venue} {...bind('venue')} />
          <SelectField label="Category" {...bind('category')}>
            {CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {formatCategory(category)}
              </option>
            ))}
          </SelectField>
          <InputField
            label="Starts"
            type="datetime-local"
            error={fields.startsAt}
            {...bind('startsAt')}
          />
          <InputField
            label="Ticket price (₹)"
            type="number"
            min="0"
            step="0.01"
            error={fields.price}
            {...bind('price')}
          />
          {!event && (
            <InputField
              label="Seats available"
              type="number"
              min="0"
              step="1"
              error={fields.seatsAvailable}
              {...bind('seatsAvailable')}
            />
          )}
        </div>
        {message && <Alert>{message}</Alert>}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Close
          </Button>
          <Button type="submit" disabled={submitting}>
            {event ? 'Save changes' : 'Add event'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
