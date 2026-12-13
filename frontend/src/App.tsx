import { Navigate, Route, Routes } from 'react-router';
import { RequireAdmin, RequireSession } from './auth/guards';
import { SessionProvider } from './auth/session';
import { AdminLayout } from './components/AdminLayout';
import { Layout } from './components/Layout';
import { ToastProvider } from './components/Toast';
import { AdminPage } from './pages/AdminPage';
import { BookingsPage } from './pages/BookingsPage';
import { EventBookingsPage } from './pages/EventBookingsPage';
import { EventsPage } from './pages/EventsPage';
import { FindTicketPage } from './pages/FindTicketPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { SalesPage } from './pages/SalesPage';
import { SeatsPage } from './pages/SeatsPage';
import { TeamPage } from './pages/TeamPage';

export function App() {
  return (
    <SessionProvider>
      <ToastProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route element={<RequireSession />}>
            <Route element={<Layout />}>
              <Route index element={<EventsPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route element={<RequireAdmin />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<AdminPage />} />
                  <Route path="events/:id" element={<EventBookingsPage />} />
                  <Route path="sold" element={<SalesPage key="sold" report="sold" />} />
                  <Route path="revenue" element={<SalesPage key="revenue" report="revenue" />} />
                  <Route path="refunds" element={<SalesPage key="refunds" report="refunds" />} />
                  <Route path="seats" element={<SeatsPage />} />
                  <Route path="tickets" element={<FindTicketPage />} />
                  <Route path="team" element={<TeamPage />} />
                </Route>
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ToastProvider>
    </SessionProvider>
  );
}
