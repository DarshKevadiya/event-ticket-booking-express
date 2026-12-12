import { useCallback, useState } from 'react';
import { type EventFilters, NO_FILTERS, type TicketEvent } from '../api/types';
import { useSession } from '../auth/session';
import { BookDialog } from '../components/BookDialog';
import { Button } from '../components/Button';
import { EventAgenda } from '../components/EventAgenda';
import { FilterBar } from '../components/FilterBar';
import { LoadState } from '../components/LoadState';
import { bookingState } from '../lib/availability';
import { useDebounced, useLoad, useNow } from '../lib/hooks';

const BOOK_LABELS = { open: 'Book', soldOut: 'Sold out', started: 'Started' };

export function EventsPage() {
  const { api } = useSession();
  const now = useNow();
  const [filters, setFilters] = useState<EventFilters>(NO_FILTERS);
  const [selected, setSelected] = useState<TicketEvent | null>(null);
  const settledFilters = useDebounced(filters);
  const loadEvents = useCallback(() => api.listEvents(settledFilters), [api, settledFilters]);
  const { data: events, error, reload } = useLoad(loadEvents);

  const filtering = Object.values(filters).some((value) => value !== '');
  const clearFilters = () => setFilters(NO_FILTERS);

  function closeDialog() {
    setSelected(null);
    reload(); // Seats may have changed, whether or not the booking went through.
  }

  return (
    <>
      <div className="bg-ink pb-8 text-white">
        <div className="mx-auto max-w-5xl px-4">
          <h1 className="pt-6 pb-5 text-5xl leading-none font-extrabold sm:text-7xl">What’s on</h1>
          <FilterBar filters={filters} onChange={setFilters} />
        </div>
      </div>
      <main className="mx-auto max-w-5xl px-4 py-8">
        {filtering && (
          <button
            type="button"
            onClick={clearFilters}
            className="mb-4 min-h-11 font-semibold underline"
          >
            Clear filters
          </button>
        )}
        {error || !events ? (
          <LoadState error={error} onRetry={reload} />
        ) : events.length === 0 ? (
          <p className="py-10 text-lg text-ink-soft">
            {filtering
              ? 'No events match these filters. Try a wider date or price range.'
              : 'No upcoming events yet. Check back soon.'}
          </p>
        ) : (
          <EventAgenda
            events={events}
            renderActions={(event) => {
              const state = bookingState(event, now);
              return (
                <Button
                  className="min-w-28"
                  disabled={state !== 'open'}
                  onClick={() => setSelected(event)}
                >
                  {BOOK_LABELS[state]}
                </Button>
              );
            }}
          />
        )}
      </main>
      {selected && <BookDialog event={selected} onClose={closeDialog} />}
    </>
  );
}
