import { Link, NavLink, Outlet } from 'react-router';
import { useSession } from '../auth/session';
import { Logo } from './Logo';

export function Layout() {
  const { user, logOut } = useSession();
  const links = [
    { to: '/', label: 'Events' },
    { to: '/bookings', label: 'My bookings' },
    ...(user?.role === 'admin' ? [{ to: '/admin', label: 'Manage events' }] : []),
  ];

  return (
    <>
      <header className="bg-ink text-white">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-x-6 gap-y-1 px-4 py-3">
          <Link to="/" className="mr-auto">
            <Logo />
          </Link>
          <nav className="order-last flex w-full gap-5 sm:order-none sm:w-auto">
            {links.map(({ to, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `border-b-2 py-2 font-medium ${isActive ? 'border-marigold' : 'border-transparent text-white/75 hover:text-white'}`
                }
              >
                {label}
              </NavLink>
            ))}
          </nav>
          <span className="max-w-32 truncate text-white/75">{user?.name}</span>
          <button type="button" onClick={logOut} className="py-2 font-medium hover:text-marigold">
            Log out
          </button>
        </div>
      </header>
      <Outlet />
    </>
  );
}
