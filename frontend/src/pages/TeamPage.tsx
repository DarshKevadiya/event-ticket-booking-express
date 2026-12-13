import { type FormEvent, useState } from 'react';
import type { User } from '../api/types';
import { useSession } from '../auth/session';
import { Alert } from '../components/Alert';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { InputField } from '../components/Field';
import { LoadState } from '../components/LoadState';
import { useToast } from '../components/Toast';
import { useLoad, useSubmit } from '../lib/hooks';

export function TeamPage() {
  const { api, user } = useSession();
  const showToast = useToast();
  const { data: admins, error, reload } = useLoad(api.admins);
  const [email, setEmail] = useState('');
  const [removing, setRemoving] = useState<User | null>(null);
  const { submit, submitting, message, fields } = useSubmit(async () => {
    const added = await api.addAdmin(email);
    showToast(`${added.name} is now an admin. They may need to log in again to see this page.`);
    setEmail('');
    reload();
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  async function remove(admin: User) {
    await api.removeAdmin(admin.id);
    showToast(`${admin.name} is no longer an admin.`);
    setRemoving(null);
    reload();
  }

  return (
    <>
      <h1 className="text-4xl font-extrabold sm:text-5xl">Admins</h1>
      <p className="mt-2 text-ink-soft">
        Admins can change events, see who booked, and cancel and refund bookings.
      </p>
      <form onSubmit={handleSubmit} className="my-6 flex flex-wrap items-end gap-3">
        <InputField
          label="Email of a registered user"
          type="email"
          className="w-full max-w-sm"
          required
          error={fields.email}
          value={email}
          onChange={(change) => setEmail(change.target.value)}
        />
        <Button type="submit" disabled={submitting}>
          Add admin
        </Button>
      </form>
      {message && (
        <div className="mb-6">
          <Alert>{message}</Alert>
        </div>
      )}
      {error || !admins ? (
        <LoadState error={error} onRetry={reload} />
      ) : (
        <ul className="divide-y divide-line rounded-xl bg-white px-4 sm:px-6">
          {admins.map((admin) => (
            <li
              key={admin.id}
              aria-label={admin.name}
              className="flex min-h-18 items-center justify-between gap-4 py-3"
            >
              <div className="min-w-0">
                <p className="font-semibold">{admin.name}</p>
                <p className="text-sm break-words text-ink-soft">{admin.email}</p>
              </div>
              {admin.id === user?.id ? (
                <span className="text-ink-soft">You</span>
              ) : (
                <Button variant="quietDanger" onClick={() => setRemoving(admin)}>
                  Remove
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}
      {removing && (
        <ConfirmDialog
          title={`Remove ${removing.name} as an admin?`}
          confirmLabel="Remove admin"
          onConfirm={() => remove(removing)}
          onClose={() => setRemoving(null)}
        >
          They keep their account and bookings, and can be added again later.
        </ConfirmDialog>
      )}
    </>
  );
}
