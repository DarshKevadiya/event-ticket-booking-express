import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, createApi } from '../src/api/client';
import { NO_FILTERS } from '../src/api/types';

const fetchMock = vi.fn();
const onSessionExpired = vi.fn();
const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

beforeEach(() => {
  fetchMock.mockReset();
  onSessionExpired.mockReset();
  vi.stubGlobal('fetch', fetchMock);
});

describe('API client', () => {
  it('sends the token and a JSON body', async () => {
    fetchMock.mockResolvedValue(json(201, { booking: { id: 'b1' } }));
    const booking = await createApi('tok', onSessionExpired).book('e1', 2);
    expect(booking).toEqual({ id: 'b1' });
    const [url, options] = fetchMock.mock.calls[0]!;
    expect(url).toBe('/api/events/e1/book');
    expect(options.headers.Authorization).toBe('Bearer tok');
    expect(JSON.parse(options.body)).toEqual({ tickets: 2 });
  });

  it('turns an error answer into an ApiError with its message and fields', async () => {
    const fields = { email: 'Bad email.' };
    fetchMock.mockResolvedValue(json(400, { error: { code: 'X', message: 'Bad email.', fields } }));
    const error = await createApi(null, onSessionExpired)
      .login({ email: '', password: '' })
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 400, message: 'Bad email.', fields });
  });

  it('explains when the server cannot be reached or answers with something else', async () => {
    const api = createApi(null, onSessionExpired);
    fetchMock.mockRejectedValueOnce(new TypeError('Failed to fetch'));
    await expect(api.listEvents(NO_FILTERS)).rejects.toThrow(/reach the server/);
    fetchMock.mockResolvedValueOnce(new Response('<html>Bad gateway</html>', { status: 502 }));
    await expect(api.listEvents(NO_FILTERS)).rejects.toThrow(/reach the server/);
  });

  it('ends the session on a 401, but not when a login attempt fails', async () => {
    const unauthorized = () => json(401, { error: { code: 'UNAUTHORIZED', message: 'No.' } });
    fetchMock.mockImplementation(async () => unauthorized());
    await createApi(null, onSessionExpired).login({ email: 'a', password: 'b' }).catch(() => {});
    expect(onSessionExpired).not.toHaveBeenCalled();
    await createApi('old', onSessionExpired).myBookings().catch(() => {});
    expect(onSessionExpired).toHaveBeenCalledOnce();
  });

  it('lists without filters, and searches with only the filters in use', async () => {
    fetchMock.mockImplementation(async () => json(200, { events: [] }));
    const api = createApi('tok', onSessionExpired);
    await api.listEvents(NO_FILTERS);
    expect(fetchMock.mock.calls[0]![0]).toBe('/api/events');

    await api.listEvents({ ...NO_FILTERS, name: ' rock ', dateFrom: '2030-07-01', dateTo: '2030-07-01' });
    const url = new URL(fetchMock.mock.calls[1]![0], 'http://x');
    expect(url.pathname).toBe('/api/events/search');
    expect(Object.fromEntries(url.searchParams)).toEqual({
      name: 'rock',
      // The user's whole local day, not the UTC day.
      dateFrom: new Date('2030-07-01T00:00:00').toISOString(),
      dateTo: new Date('2030-07-01T23:59:59.999').toISOString(),
    });
  });

  it('copes with an empty 204 answer', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await expect(createApi('tok', onSessionExpired).deleteEvent('e1')).resolves.toBeUndefined();
  });
});
