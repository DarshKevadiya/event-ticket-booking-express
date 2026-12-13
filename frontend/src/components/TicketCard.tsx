import { type ReactNode, useId } from 'react';
import type { Category, TicketEvent } from '../api/types';
import { formatCategory, formatTime, formatWeekday } from '../lib/format';

const STUB_COLORS: Record<Category, string> = {
  concert: 'bg-concert',
  conference: 'bg-conference',
  sports: 'bg-sports',
  theatre: 'bg-theatre',
};

interface TicketCardProps {
  event: Pick<TicketEvent, 'name' | 'venue' | 'category' | 'startsAt'>;
  /** Month shown on the stub, for lists that are not grouped by month. */
  month?: string;
  muted?: boolean;
  details: ReactNode;
  actions?: ReactNode;
}

/** An event drawn as a ticket: the date on a coloured stub, details and actions beside it. */
export function TicketCard({ event, month, muted, details, actions }: TicketCardProps) {
  const titleId = useId();
  return (
    <article aria-labelledby={titleId} className="ticket flex rounded-xl bg-white">
      <div
        className={`flex w-26 shrink-0 flex-col items-center justify-center px-2 py-4 text-center text-sm font-medium text-white ${muted ? 'bg-ink-soft' : STUB_COLORS[event.category]}`}
      >
        <span>{formatWeekday(event.startsAt)}</span>
        <span className="font-display text-4xl leading-none font-extrabold">
          {new Date(event.startsAt).getDate()}
        </span>
        {month && <span>{month}</span>}
        <span className="mt-1">{formatTime(event.startsAt)}</span>
      </div>
      <div className="flex min-w-0 grow flex-col gap-4 border-l-2 border-dashed border-line p-4 sm:flex-row sm:items-center sm:px-6">
        <div className="min-w-0 grow">
          <h3 id={titleId} className="text-xl leading-tight font-bold text-balance">
            {event.name}
          </h3>
          <p className="mt-1 text-ink-soft">
            {event.venue} <span aria-hidden="true">/</span> {formatCategory(event.category)}
          </p>
          <div className="mt-2">{details}</div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2 sm:max-w-84 sm:justify-end">{actions}</div>}
      </div>
    </article>
  );
}
