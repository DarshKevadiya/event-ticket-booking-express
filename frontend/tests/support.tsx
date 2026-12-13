import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { App } from '../src/App';
import type { AdminBooking, AdminEvent, Booking, TicketEvent, User } from '../src/api/types';

const DAY = 24 * 60 * 60 * 1000;
export const inDays = (days: number) => new Date(Date.now() + days * DAY).toISOString();

export const user: User = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'user' };
export const admin: User = { ...user, id: 'a1', name: 'Boss', role: 'admin' };

export const jazz: TicketEvent = {
  id: 'e1',
  code: 'JAZZ-01',
  name: 'Midnight Jazz',
  venue: 'Blue Room',
  category: 'concert',
  startsAt: inDays(3),
  price: 500,
  seatsAvailable: 5,
};

export const booking: Booking = {
  id: 'b1',
  ticketCode: 'TKT-0A1B2C3D4E5F',
  paymentId: 'PAY-F5E4D3C2B1A0',
  event: jazz,
  tickets: 2,
  totalPrice: 1000,
  bookedAt: inDays(-1),
  status: 'confirmed',
  cancelledAt: null,
  cancelledBy: null,
  refundId: null,
};

export const adminJazz: AdminEvent = { ...jazz, cancelledAt: null, ticketsSold: 0, revenue: 0 };
export const adminBooking: AdminBooking = {
  ...booking,
  customer: { name: 'Ravi', email: 'ravi@example.com' },
};
export const refund = {
  status: 'cancelled',
  cancelledAt: inDays(0),
  refundId: 'RFD-112233445566',
} as const;

interface Call {
  method: string;
  url: string;
  body: unknown;
}
type Handler = (call: Call) => [status: number, body?: unknown];

/**
 * Replaces `fetch` with handlers keyed by "METHOD /path" (the query string is ignored).
 * Returns every call made, so tests can check what the UI sent.
 */
export function fakeServer(handlers: Record<string, Handler>): Call[] {
  const calls: Call[] = [];
  vi.stubGlobal('fetch', async (url: string, options: RequestInit) => {
    const method = options.method!;
    const call = { method, url, body: options.body && JSON.parse(options.body as string) };
    calls.push(call);
    const handler = handlers[`${method} ${url.split('?')[0]}`];
    if (!handler) throw new Error(`No handler for ${method} ${url}`);
    const [status, body] = handler(call);
    return new Response(body === undefined ? null : JSON.stringify(body), { status });
  });
  return calls;
}

export const apiError = (code: string, message: string, fields?: Record<string, string>) => ({
  error: { code, message, fields },
});

/** Renders the whole app at `path`, logged in as `as` unless it is null. */
export function renderApp(path: string, as: User | null) {
  if (as) localStorage.setItem('session', JSON.stringify({ token: 'tok', user: as }));
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}
