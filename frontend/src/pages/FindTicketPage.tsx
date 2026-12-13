import { type FormEvent, useState } from 'react';
import type { AdminBooking } from '../api/types';
import { useSession } from '../auth/session';
import { AdminBookingCard } from '../components/AdminBookingCard';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { InputField } from '../components/Field';
import { useSubmit } from '../lib/hooks';

export function FindTicketPage() {
  const { api } = useSession();
  const [code, setCode] = useState('');
  const [booking, setBooking] = useState<AdminBooking | null>(null);
  const { submit, submitting, message } = useSubmit(async () => {
    setBooking(null); // Never leave the last person's ticket on screen beside a new code.
    setBooking(await api.findBooking(code.trim()));
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold sm:text-5xl">Find a ticket</h1>
      <form onSubmit={handleSubmit} className="my-6 flex flex-wrap items-end gap-3">
        <InputField
          label="Ticket code"
          className="w-full max-w-sm"
          placeholder="TKT-9F86D081884C"
          autoComplete="off"
          autoCapitalize="characters"
          required
          pattern=".*\S.*"
          value={code}
          onChange={(change) => setCode(change.target.value)}
        />
        <Button type="submit" disabled={submitting}>
          Find booking
        </Button>
      </form>
      {message && <Alert>{message}</Alert>}
      {booking && (
        <AdminBookingCard booking={booking} showEvent onCancelled={setBooking} />
      )}
    </>
  );
}
