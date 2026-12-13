import { NavLink, Outlet } from 'react-router';

const TABS = [
  { to: '/admin', label: 'Events', end: true },
  { to: '/admin/tickets', label: 'Find a ticket' },
  { to: '/admin/refunds', label: 'Refunds' },
  { to: '/admin/team', label: 'Admins' },
];

/** Frame and tabs shared by the admin pages. */
export function AdminLayout() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-8">
      <nav aria-label="Admin" className="mb-6 flex flex-wrap gap-x-6 border-b border-line">
        {TABS.map(({ label, ...link }) => (
          <NavLink
            key={link.to}
            {...link}
            className={({ isActive }) =>
              `-mb-px border-b-2 py-3 font-medium ${isActive ? 'border-ink' : 'border-transparent text-ink-soft hover:text-ink'}`
            }
          >
            {label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </main>
  );
}
