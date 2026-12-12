import { Navigate, Outlet, useLocation } from 'react-router';
import { useSession } from './session';

/** Sends visitors to login and remembers which page they wanted. */
export function RequireSession() {
  const { user } = useSession();
  const { pathname } = useLocation();
  return user ? <Outlet /> : <Navigate to="/login" replace state={{ from: pathname }} />;
}

/** Only hides the page. The API enforces the admin role on every request. */
export function RequireAdmin() {
  const { user } = useSession();
  return user?.role === 'admin' ? <Outlet /> : <Navigate to="/" replace />;
}
