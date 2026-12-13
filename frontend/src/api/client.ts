import type {
  AdminBooking,
  AdminEvent,
  Booking,
  EventDetails,
  EventFilters,
  EventPeriod,
  Session,
  Summary,
  TicketEvent,
  User,
} from './types';

/** Set only when the frontend is hosted separately from the API. */
const BASE_URL: string = import.meta.env.VITE_API_URL ?? '';

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
    readonly fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

export type Api = ReturnType<typeof createApi>;

export function createApi(token: string | null, onSessionExpired: () => void) {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await send(method, path, token, body);
    if (response.status === 204) return undefined as T;
    if (response.ok) return (await response.json()) as T;

    if (response.status === 401 && token) onSessionExpired();
    throw await toApiError(response);
  }

  return {
    register: (input: { name: string; email: string; password: string }) =>
      request<Session>('POST', '/auth/register', input),
    login: (input: { email: string; password: string }) =>
      request<Session>('POST', '/auth/login', input),

    listEvents: async (filters: EventFilters) => {
      const query = toQuery(filters).toString();
      const path = query ? `/events/search?${query}` : '/events';
      return (await request<{ events: TicketEvent[] }>('GET', path)).events;
    },
    createEvent: (event: EventDetails) => request<unknown>('POST', '/events', event),
    updateEvent: (id: string, changes: Partial<EventDetails>) =>
      request<unknown>('PUT', `/events/${id}`, changes),
    deleteEvent: (id: string) => request<void>('DELETE', `/events/${id}`),
    addSeats: (id: string, seats: number) =>
      request<unknown>('POST', `/events/${id}/add-seats`, { seats }),

    book: async (eventId: string, tickets: number) =>
      (await request<{ booking: Booking }>('POST', `/events/${eventId}/book`, { tickets })).booking,
    myBookings: async () => (await request<{ bookings: Booking[] }>('GET', '/bookings/me')).bookings,
    cancelBooking: (id: string) => request<unknown>('POST', `/bookings/${id}/cancel`),

    // Admins only.
    summary: async () => (await request<{ summary: Summary }>('GET', '/admin/summary')).summary,
    adminEvents: async (period: EventPeriod, filters: EventFilters) => {
      const query = new URLSearchParams([['when', period], ...toQuery(filters)]);
      return (await request<{ events: AdminEvent[] }>('GET', `/admin/events?${query}`)).events;
    },
    cancelEvent: (id: string) =>
      request<{ cancelledBookings: number; refundedAmount: number }>('POST', `/events/${id}/cancel`),
    eventBookings: (id: string) =>
      request<{ event: AdminEvent; bookings: AdminBooking[] }>('GET', `/admin/events/${id}/bookings`),
    bookingsByStatus: async (status: Booking['status']) =>
      (await request<{ bookings: AdminBooking[] }>('GET', `/admin/bookings?status=${status}`))
        .bookings,
    findBooking: async (ticketCode: string) => {
      const path = `/admin/bookings/by-code/${encodeURIComponent(ticketCode)}`;
      return (await request<{ booking: AdminBooking }>('GET', path)).booking;
    },
    cancelBookingAsAdmin: async (id: string) =>
      (await request<{ booking: AdminBooking }>('POST', `/admin/bookings/${id}/cancel`)).booking,
    admins: async () => (await request<{ admins: User[] }>('GET', '/admin/admins')).admins,
    addAdmin: async (email: string) =>
      (await request<{ admin: User }>('POST', '/admin/admins', { email })).admin,
    removeAdmin: (id: string) => request<void>('DELETE', `/admin/admins/${id}`),
  };
}

async function send(method: string, path: string, token: string | null, body: unknown) {
  try {
    return await fetch(`${BASE_URL}/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw unreachable(0);
  }
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const { error } = await response.json();
    return new ApiError(response.status, error.message, error.fields);
  } catch {
    // Not our API's JSON, so the answer came from a proxy in front of it.
    return unreachable(response.status);
  }
}

const unreachable = (status: number) =>
  new ApiError(status, 'We could not reach the server. Check your connection and try again.');

/** Keeps the filters in use. Dates cover whole days in the user's own time zone. */
function toQuery({ dateFrom, dateTo, ...rest }: EventFilters): URLSearchParams {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(rest)) {
    if (value.trim()) query.set(key, value.trim());
  }
  if (dateFrom) query.set('dateFrom', new Date(`${dateFrom}T00:00:00`).toISOString());
  if (dateTo) query.set('dateTo', new Date(`${dateTo}T23:59:59.999`).toISOString());
  return query;
}
