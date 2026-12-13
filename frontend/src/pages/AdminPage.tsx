import { useCallback, useState } from 'react';
import { type AdminEvent, type EventFilters, type EventPeriod, NO_FILTERS } from '../api/types';
import { useSession } from '../auth/session';
import { AddSeatsDialog } from '../components/AddSeatsDialog';
import { Button, ButtonLink } from '../components/Button';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { EventAgenda } from '../components/EventAgenda';
import { EventFormDialog } from '../components/EventFormDialog';
import { FilterBar } from '../components/FilterBar';
import { LoadState } from '../components/LoadState';
import { SummaryStrip } from '../components/SummaryStrip';
import { useToast } from '../components/Toast';
import { formatMoney, pluralize } from '../lib/format';
import { useDebounced, useLoad, useNow } from '../lib/hooks';

type OpenDialog =
  | { action: 'add' }
  | { action: 'edit' | 'seats' | 'cancel' | 'delete'; event: AdminEvent };

const PERIODS = [
  { value: 'upcoming', label: 'Upcoming' },
  { value: 'past', label: 'Past' },
] as const;

export function AdminPage() {
  const { api } = useSession();
  const now = useNow();
  const showToast = useToast();
  const [period, setPeriod] = useState<EventPeriod>('upcoming');
  const [filters, setFilters] = useState<EventFilters>(NO_FILTERS);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const settledFilters = useDebounced(filters);
  const loadEvents = useCallback(
    () => api.adminEvents(period, settledFilters),
    [api, period, settledFilters],
  );
  const { data: events, error, reload } = useLoad(loadEvents);
  const { data: summary, reload: reloadSummary } = useLoad(api.summary);
  const filtering = Object.values(filters).some((value) => value !== '');

  function closeDialog() {
    setDialog(null);
    reload();
    reloadSummary();
  }

  async function cancel(event: AdminEvent) {
    const { cancelledBookings, refundedAmount } = await api.cancelEvent(event.id);
    showToast(
      `Cancelled ${event.name}. ${pluralize(cancelledBookings, 'booking')} cancelled, ${formatMoney(refundedAmount)} refunded.`,
    );
    closeDialog();
  }

  async function remove(event: AdminEvent) {
    await api.deleteEvent(event.id);
    showToast(`Deleted ${event.name}.`);
    closeDialog();
  }

  function renderActions(event: AdminEvent) {
    const upcoming = new Date(event.startsAt) > now;
    const active = upcoming && !event.cancelledAt;
    const open = (action: Exclude<OpenDialog['action'], 'add'>) => () => setDialog({ action, event });
    return (
      <>
        <ButtonLink to={`/admin/events/${event.id}`}>Bookings</ButtonLink>
        {active && (
          <>
            <Button variant="secondary" onClick={open('edit')}>
              Edit
            </Button>
            <Button variant="secondary" onClick={open('seats')}>
              Add seats
            </Button>
            <Button variant="quietDanger" onClick={open('cancel')}>
              Cancel event
            </Button>
          </>
        )}
        {upcoming && event.ticketsSold === 0 && (
          <Button variant="quietDanger" onClick={open('delete')}>
            Delete
          </Button>
        )}
      </>
    );
  }

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-4xl font-extrabold sm:text-5xl">Manage events</h1>
        <Button onClick={() => setDialog({ action: 'add' })}>Add event</Button>
      </div>

      <SummaryStrip summary={summary} />

      <div className="mb-8 space-y-3">
        <fieldset className="flex gap-2">
          <legend className="sr-only">Period</legend>
          {PERIODS.map(({ value, label }) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center rounded-full px-4 font-medium ring-1 ring-line ring-inset has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-marigold-deep"
            >
              <input
                type="radio"
                name="period"
                className="sr-only"
                checked={period === value}
                onChange={() => setPeriod(value)}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <details className="rounded-xl bg-ink text-white">
          <summary className="min-h-11 cursor-pointer px-4 py-3 font-medium">
            Search and filter{filtering && ' (on)'}
          </summary>
          <div className="space-y-4 px-4 pb-4">
            <FilterBar filters={filters} onChange={setFilters} />
            {filtering && (
              <button
                type="button"
                className="min-h-11 font-semibold underline"
                onClick={() => setFilters(NO_FILTERS)}
              >
                Clear filters
              </button>
            )}
          </div>
        </details>
      </div>

      {error || !events ? (
        <LoadState error={error} onRetry={reload} />
      ) : events.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">
          {filtering
            ? 'No events match these filters.'
            : period === 'past'
              ? 'No events have taken place yet.'
              : 'No upcoming events. Add the first one.'}
        </p>
      ) : (
        <EventAgenda
          events={events}
          isMuted={(event) => event.cancelledAt !== null}
          renderNotes={(event) => (
            <p className="mt-1 flex flex-wrap gap-x-4 text-sm text-ink-soft">
              <span>
                {pluralize(event.ticketsSold, 'ticket')} sold for {formatMoney(event.revenue)}
              </span>
              {event.cancelledAt && (
                <span className="font-semibold text-danger">Event cancelled</span>
              )}
            </p>
          )}
          renderActions={renderActions}
        />
      )}

      {dialog?.action === 'add' && <EventFormDialog onClose={closeDialog} />}
      {dialog?.action === 'edit' && <EventFormDialog event={dialog.event} onClose={closeDialog} />}
      {dialog?.action === 'seats' && <AddSeatsDialog event={dialog.event} onClose={closeDialog} />}
      {dialog?.action === 'cancel' && (
        <ConfirmDialog
          title={`Cancel ${dialog.event.name}?`}
          confirmLabel="Cancel event"
          onConfirm={() => cancel(dialog.event)}
          onClose={closeDialog}
        >
          Every booking will be cancelled and refunded:{' '}
          {pluralize(dialog.event.ticketsSold, 'ticket')} for {formatMoney(dialog.event.revenue)}. This
          cannot be undone.
        </ConfirmDialog>
      )}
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
    </>
  );
}
