import type { Summary } from '../api/types';
import { formatMoney } from '../lib/format';

/** Totals for the whole business. Shows dashes until they have loaded. */
export function SummaryStrip({ summary }: { summary?: Summary }) {
  const figures = [
    { label: 'Tickets sold', value: summary?.ticketsSold.toLocaleString('en-IN') },
    { label: 'Revenue', value: summary && formatMoney(summary.revenue) },
    { label: 'Refunded', value: summary && formatMoney(summary.refunded) },
    { label: 'Seats left', value: summary?.seatsLeft.toLocaleString('en-IN') },
  ];
  return (
    <dl className="mb-6 grid grid-cols-2 gap-x-6 gap-y-4 rounded-xl bg-white p-4 sm:grid-cols-4 sm:px-6">
      {figures.map(({ label, value }) => (
        <div key={label}>
          <dt className="text-sm text-ink-soft">{label}</dt>
          <dd className="font-display text-3xl font-extrabold">{value ?? '–'}</dd>
        </div>
      ))}
    </dl>
  );
}
