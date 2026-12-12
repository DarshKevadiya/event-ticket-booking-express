import type { ReactNode } from 'react';
import type { TicketEvent } from '../api/types';
import { formatMonth, formatPrice, pluralize } from '../lib/format';
import { TicketCard } from './TicketCard';

const FEW_SEATS = 10;

interface EventAgendaProps {
  /** Sorted by start time, as the API returns them. */
  events: TicketEvent[];
  renderActions: (event: TicketEvent) => ReactNode;
}

/** Events in date order under a heading for each month. */
export function EventAgenda({ events, renderActions }: EventAgendaProps) {
  const months = new Map<string, TicketEvent[]>();
  for (const event of events) {
    const month = formatMonth(event.startsAt);
    months.set(month, [...(months.get(month) ?? []), event]);
  }

  return (
    <div className="space-y-10">
      {[...months].map(([month, monthEvents]) => (
        <section key={month}>
          <h2 className="mb-3 text-2xl font-bold">{month}</h2>
          <ul className="space-y-3">
            {monthEvents.map((event) => (
              <li key={event.id}>
                <TicketCard
                  event={event}
                  details={<PriceAndSeats event={event} />}
                  actions={renderActions(event)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function PriceAndSeats({ event }: { event: TicketEvent }) {
  const { price, seatsAvailable } = event;
  const runningLow = seatsAvailable > 0 && seatsAvailable <= FEW_SEATS;
  return (
    <p className="flex flex-wrap gap-x-4">
      <span className="font-semibold">{formatPrice(price)}</span>
      <span className={runningLow ? 'font-semibold text-danger' : 'text-ink-soft'}>
        {seatsAvailable === 0 ? 'No seats left' : `${pluralize(seatsAvailable, 'seat')} left`}
      </span>
    </p>
  );
}
