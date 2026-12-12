import { useCallback, useState } from 'react';
import { NO_FILTERS, type TicketEvent } from '../api/types';
import { useSession } from '../auth/session';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { Button } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventAgenda } from '../components/EventAgenda';
import { EventFormDialog } from '../components/EventFormDialog';
import { LoadState } from '../components/LoadState';
import { useToast } from '../components/Toast';
import { useLoad } from '../lib/hooks';

type OpenDialog =
  | { action: 'add' }
  | { action: 'edit' | 'seats' | 'delete'; event: TicketEvent };

export function AdminPage() {
  const { api } = useSession();
  const showToast = useToast();
  const loadEvents = useCallback(() => api.listEvents(NO_FILTERS), [api]);
  const { data: events, error, reload } = useLoad(loadEvents);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);

  function closeDialog() {
    setDialog(null);
    reload();
  }

  async function remove(event: TicketEvent) {
    await api.deleteEvent(event.id);
    showToast(`Deleted ${event.name}.`);
    closeDialog();
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
        <Button onClick={() => setDialog({ action: 'add' })}>Add event</Button>
      </div>

      {error || !events ? (
        <LoadState error={error} onRetry={reload} />
      ) : events.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">No upcoming events. Add the first one.</p>
      ) : (
        <EventAgenda
          events={events}
          renderActions={(event) => (
            <>
              <Button variant="secondary" onClick={() => setDialog({ action: 'edit', event })}>
                Edit
              </Button>
              <Button variant="secondary" onClick={() => setDialog({ action: 'seats', event })}>
                Add seats
              </Button>
              <Button variant="quietDanger" onClick={() => setDialog({ action: 'delete', event })}>
                Delete
              </Button>
            </>
          )}
        />
      )}

      {dialog?.action === 'add' && <EventFormDialog onClose={closeDialog} />}
      {dialog?.action === 'edit' && <EventFormDialog event={dialog.event} onClose={closeDialog} />}
      {dialog?.action === 'seats' && <AddSeatsDialog event={dialog.event} onClose={closeDialog} />}
      {dialog?.action === 'delete' && (
        <ConfirmDialog
          title={`Delete ${dialog.event.name}?`}
          confirmLabel="Delete event"
          onConfirm={() => remove(dialog.event)}
          onClose={closeDialog}
        >
          It will disappear from the listings. Events that people hold tickets for cannot be deleted.
        </ConfirmDialog>
      )}
    </main>
  );
}
