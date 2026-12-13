import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { apiError, booking, fakeServer, inDays, jazz, renderApp, user } from './support';

const eventsOnce = (...events: unknown[]) => ({
  'GET /api/events': () => [200, { events }] as [number, unknown],
});

describe('events page', () => {
  it('shows each event with its details', async () => {
    fakeServer(eventsOnce(jazz));
    renderApp('/', user);
    const row = await screen.findByRole('article', { name: jazz.name });
    for (const text of ['Blue Room', '₹500', '5 seats left']) {
      expect(within(row).getByText(new RegExp(text))).toBeInTheDocument();
    }
  });

  it('disables booking for sold-out and started events', async () => {
    fakeServer(
      eventsOnce(
        { ...jazz, seatsAvailable: 0 },
        { ...jazz, id: 'e2', name: 'Early Show', startsAt: inDays(-0.01) },
      ),
    );
    renderApp('/', user);
    const soldOut = await screen.findByRole('article', { name: jazz.name });
    expect(within(soldOut).getByRole('button', { name: 'Sold out' })).toBeDisabled();
    const started = screen.getByRole('article', { name: 'Early Show' });
    expect(within(started).getByRole('button', { name: 'Started' })).toBeDisabled();
  });

  it('says so when there are no events, and offers a retry after a failure', async () => {
    let healthy = false;
    fakeServer({
      'GET /api/events': () =>
        healthy ? [200, { events: [] }] : [500, apiError('INTERNAL_ERROR', 'Server trouble.')],
    });
    renderApp('/', user);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server trouble.');
    healthy = true;
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText(/No upcoming events/)).toBeInTheDocument();
  });

  it('searches as filters change, and clears them', async () => {
    const calls = fakeServer({
      ...eventsOnce(jazz),
      'GET /api/events/search': () => [200, { events: [] }],
    });
    renderApp('/', user);
    await screen.findByRole('article', { name: jazz.name });
    await userEvent.type(screen.getByLabelText('Event name'), 'opera');
    await userEvent.click(screen.getByRole('radio', { name: 'Theatre' }));
    expect(await screen.findByText(/No events match/)).toBeInTheDocument();
    await waitFor(() =>
      expect(calls.at(-1)!.url).toBe('/api/events/search?name=opera&category=theatre'),
    );
    await userEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    expect(await screen.findByRole('article', { name: jazz.name })).toBeInTheDocument();
  });
});

describe('booking tickets', () => {
  async function openDialog() {
    const row = await screen.findByRole('article', { name: jazz.name });
    await userEvent.click(within(row).getByRole('button', { name: 'Book' }));
    return screen.getByRole('dialog', { name: jazz.name });
  }

  it('books the chosen number of tickets and refreshes the seats', async () => {
    let seatsAvailable = 5;
    const calls = fakeServer({
      'GET /api/events': () => [200, { events: [{ ...jazz, seatsAvailable }] }],
      'POST /api/events/e1/book': () => {
        seatsAvailable = 2;
        return [201, { booking: { ...booking, tickets: 3 } }];
      },
    });
    renderApp('/', user);
    const dialog = await openDialog();
    await userEvent.click(within(dialog).getByRole('button', { name: 'One more ticket' }));
    await userEvent.click(within(dialog).getByRole('button', { name: 'One more ticket' }));
    expect(within(dialog).getByText('₹1,500')).toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Book 3 tickets' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Booked 3 tickets for Midnight Jazz. Ticket code: TKT-0A1B2C3D4E5F',
    );
    expect(await screen.findByText(/2 seats left/)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(calls.find((call) => call.method === 'POST')!.body).toEqual({ tickets: 3 });
  });

  it('does not submit zero, fractions or more tickets than seats', async () => {
    fakeServer(eventsOnce(jazz));
    renderApp('/', user);
    const dialog = await openDialog();
    const input = within(dialog).getByLabelText('Tickets');
    for (const value of ['0', '1.5', '6']) {
      await userEvent.clear(input);
      await userEvent.type(input, value);
      expect(within(dialog).getByRole('button', { name: /^Book/ })).toBeDisabled();
    }
    expect(within(dialog).getByText(/whole number from 1 to 5/)).toBeInTheDocument();
  });

  it('keeps the dialog open and explains when the server refuses', async () => {
    fakeServer({
      ...eventsOnce(jazz),
      'POST /api/events/e1/book': () => [409, apiError('NOT_ENOUGH_SEATS', 'This event is sold out.')],
    });
    renderApp('/', user);
    const dialog = await openDialog();
    await userEvent.click(within(dialog).getByRole('button', { name: 'Book 1 ticket' }));
    expect(await within(dialog).findByRole('alert')).toHaveTextContent('This event is sold out.');
  });
});
