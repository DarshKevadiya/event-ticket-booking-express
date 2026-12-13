import { useCallback } from 'react';
import { NO_FILTERS } from '../api/types';
import { useSession } from '../auth/session';
import { ButtonLink } from '../components/Button';
import { EventAgenda } from '../components/EventAgenda';
import { LoadState } from '../components/LoadState';
import { SummaryStrip } from '../components/SummaryStrip';
import { formatMoney, pluralize } from '../lib/format';
import { useLoad } from '../lib/hooks';

/** The events whose seats add up to the "Seats left" total. */
export function SeatsPage() {
  const { api } = useSession();
  const loadEvents = useCallback(() => api.adminEvents('upcoming', NO_FILTERS), [api]);
  const { data, error, reload } = useLoad(loadEvents);
  const { data: summary } = useLoad(api.summary);
  const events = data?.filter((event) => !event.cancelledAt);

  return (
    <>
      <SummaryStrip summary={summary} />
      <h1 className="text-4xl font-extrabold sm:text-5xl">Seats left</h1>
      <p className="mt-2 mb-6 text-ink-soft">
        Upcoming events with the seats that can still be booked. Open the bookings to see who is
        coming.
      </p>
      {error || !events ? (
        <LoadState error={error} onRetry={reload} />
      ) : events.length === 0 ? (
        <p className="py-6 text-lg text-ink-soft">No upcoming events.</p>
      ) : (
        <EventAgenda
          events={events}
          renderNotes={(event) => (
            <p className="mt-1 text-sm text-ink-soft">
              {pluralize(event.ticketsSold, 'ticket')} sold for {formatMoney(event.revenue)}
            </p>
          )}
          renderActions={(event) => (
            <ButtonLink to={`/admin/events/${event.id}`}>Bookings</ButtonLink>
          )}
        />
      )}
    </>
  );
}
