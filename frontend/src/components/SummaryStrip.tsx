import { NavLink } from 'react-router';
import type { Summary } from '../api/types';
import { formatMoney } from '../lib/format';

/** Totals for the whole business. Each one links to the records behind it. */
export function SummaryStrip({ summary }: { summary?: Summary }) {
  const figures = [
    { to: '/admin/sold', label: 'Tickets sold', value: summary?.ticketsSold.toLocaleString('en-IN') },
    { to: '/admin/revenue', label: 'Revenue', value: summary && formatMoney(summary.revenue) },
    { to: '/admin/refunds', label: 'Refunded', value: summary && formatMoney(summary.refunded) },
    { to: '/admin/seats', label: 'Seats left', value: summary?.seatsLeft.toLocaleString('en-IN') },
  ];
  return (
    <nav aria-label="Totals" className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
      {figures.map(({ to, label, value }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            `rounded-xl bg-white p-4 ring-inset hover:ring-2 hover:ring-ink ${isActive ? 'ring-2 ring-ink' : 'ring-1 ring-line'}`
          }
        >
          <span className="block text-sm text-ink-soft underline">{label}</span>
          <span className="block font-display text-3xl font-extrabold">{value ?? '–'}</span>
        </NavLink>
      ))}
    </nav>
  );
}
