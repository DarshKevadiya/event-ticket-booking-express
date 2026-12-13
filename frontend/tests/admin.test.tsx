import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { fromLocalInput } from '../src/lib/format';
import { admin, adminJazz, apiError, fakeServer, inDays, jazz, renderApp, user } from './support';

const summary = { ticketsSold: 12, revenue: 5000, refunded: 1500, seatsLeft: 340 };
const list = {
  'GET /api/admin/events': () => [200, { events: [adminJazz] }] as [number, unknown],
  'GET /api/admin/summary': () => [200, { summary }] as [number, unknown],
};
const row = () => screen.findByRole('article', { name: jazz.name });
const openFrom = async (button: string) => {
  await userEvent.click(within(await row()).getByRole('button', { name: button }));
  return screen.getByRole('dialog');
};

describe('admin page', () => {
  it('is hidden from regular users, who land on the events', async () => {
    fakeServer({ 'GET /api/events': () => [200, { events: [jazz] }] });
    renderApp('/admin', user);
    expect(await screen.findByRole('button', { name: 'Book' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Admin' })).not.toBeInTheDocument();
  });

  it('adds an event', async () => {
    const calls = fakeServer({ ...list, 'POST /api/events': () => [201, { event: jazz }] });
    renderApp('/admin', admin);
    await userEvent.click(screen.getByRole('button', { name: 'Add event' }));
    const form = within(screen.getByRole('dialog'));
    await userEvent.type(form.getByLabelText('Event code'), 'NEW-1');
    await userEvent.type(form.getByLabelText('Name'), 'New Show');
    await userEvent.type(form.getByLabelText('Venue'), 'Main Hall');
    await userEvent.selectOptions(form.getByLabelText('Category'), 'theatre');
    fireEvent.change(form.getByLabelText('Starts'), { target: { value: '2031-01-02T19:30' } });
    await userEvent.type(form.getByLabelText('Ticket price (₹)'), '99.50');
    await userEvent.type(form.getByLabelText('Seats available'), '40');
    await userEvent.click(form.getByRole('button', { name: 'Add event' }));

    expect(await screen.findByRole('status')).toHaveTextContent('New Show');
    expect(calls.find((call) => call.method === 'POST')!.body).toEqual({
      code: 'NEW-1',
      name: 'New Show',
      venue: 'Main Hall',
      category: 'theatre',
      startsAt: fromLocalInput('2031-01-02T19:30'),
      price: 99.5,
      seatsAvailable: 40,
    });
  });

  it('edits details without sending seats, so recent bookings are not overwritten', async () => {
    const calls = fakeServer({ ...list, 'PUT /api/events/e1': () => [200, { event: jazz }] });
    renderApp('/admin', admin);
    const form = within(await openFrom('Edit'));
    expect(form.getByLabelText('Name')).toHaveValue(jazz.name);
    expect(form.queryByLabelText('Seats available')).not.toBeInTheDocument();
    await userEvent.clear(form.getByLabelText('Name'));
    await userEvent.type(form.getByLabelText('Name'), 'Renamed');
    await userEvent.click(form.getByRole('button', { name: 'Save changes' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Renamed');
    const body = calls.find((call) => call.method === 'PUT')!.body;
    expect(body).toMatchObject({ name: 'Renamed', code: 'JAZZ-01' });
    expect(body).not.toHaveProperty('seatsAvailable');
  });

  it('shows a duplicate code error inside the form', async () => {
    fakeServer({
      ...list,
      'PUT /api/events/e1': () => [409, apiError('EVENT_CODE_TAKEN', 'Code in use.')],
    });
    renderApp('/admin', admin);
    const dialog = within(await openFrom('Edit'));
    await userEvent.click(dialog.getByRole('button', { name: 'Save changes' }));
    expect(await dialog.findByRole('alert')).toHaveTextContent('Code in use.');
  });

  it('adds seats', async () => {
    const calls = fakeServer({
      ...list,
      'POST /api/events/e1/add-seats': () => [200, { event: jazz }],
    });
    renderApp('/admin', admin);
    const dialog = within(await openFrom('Add seats'));
    await userEvent.type(dialog.getByLabelText('Seats to add'), '50');
    await userEvent.click(dialog.getByRole('button', { name: 'Add seats' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Added 50 seats');
    expect(calls.find((call) => call.method === 'POST')!.body).toEqual({ seats: 50 });
  });

  it('deletes after a confirmation', async () => {
    let events = [adminJazz];
    fakeServer({
      ...list,
      'GET /api/admin/events': () => [200, { events }],
      'DELETE /api/events/e1': () => {
        events = [];
        return [204];
      },
    });
    renderApp('/admin', admin);
    const dialog = within(await openFrom('Delete'));
    await userEvent.click(dialog.getByRole('button', { name: 'Delete event' }));
    expect(await screen.findByText(/No upcoming events/)).toBeInTheDocument();
  });

  it('sums up sales, overall and for each event', async () => {
    const sold = { ...adminJazz, ticketsSold: 4, revenue: 2000 };
    fakeServer({ ...list, 'GET /api/admin/events': () => [200, { events: [sold] }] });
    renderApp('/admin', admin);
    for (const [label, value] of [
      ['Tickets sold', '12'],
      ['Revenue', '₹5,000'],
      ['Refunded', '₹1,500'],
      ['Seats left', '340'],
    ] as const) {
      expect((await screen.findByText(label)).nextSibling).toHaveTextContent(value);
    }
    expect(await row()).toHaveTextContent('4 tickets sold');
    expect(await row()).toHaveTextContent('₹2,000');
    // An event that people hold tickets for can be cancelled, but not deleted.
    expect(within(await row()).queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument();
  });

  it('filters the events and switches to past ones, which cannot be changed', async () => {
    const past = { ...adminJazz, name: 'Old Show', startsAt: inDays(-5) };
    const calls = fakeServer({
      ...list,
      'GET /api/admin/events': ({ url }) => [
        200,
        { events: url.includes('when=past') ? [past] : [adminJazz] },
      ],
    });
    renderApp('/admin', admin);
    await row();
    await userEvent.type(screen.getByLabelText('Event name'), 'show');
    await userEvent.click(screen.getByRole('radio', { name: 'Past' }));
    const old = within(await screen.findByRole('article', { name: 'Old Show' }));
    expect(old.getByRole('link', { name: 'Bookings' })).toBeInTheDocument();
    expect(old.queryByRole('button')).not.toBeInTheDocument();
    await waitFor(() =>
      expect(calls.at(-1)!.url).toBe('/api/admin/events?when=past&name=show'),
    );
  });

  it('cancels an event after a confirmation and reports the refunds', async () => {
    let cancelledAt: string | null = null;
    fakeServer({
      ...list,
      'GET /api/admin/events': () => [200, { events: [{ ...adminJazz, cancelledAt }] }],
      'POST /api/events/e1/cancel': () => {
        cancelledAt = inDays(0);
        return [200, { cancelledBookings: 3, refundedAmount: 1500 }];
      },
    });
    renderApp('/admin', admin);
    const dialog = within(await openFrom('Cancel event'));
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel event' }));
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Cancelled Midnight Jazz. 3 bookings cancelled, ₹1,500 refunded.',
    );
    expect(await screen.findByText('Event cancelled')).toBeInTheDocument();
    expect(within(await row()).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
  });
});
