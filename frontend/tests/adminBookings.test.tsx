import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { admin, adminBooking, adminJazz, apiError, fakeServer, inDays, refund, renderApp } from './support';

const BY_CODE = `GET /api/admin/bookings/by-code/${adminBooking.ticketCode}`;

describe('bookings of an event', () => {
  it('shows who booked, and refunds a booking that is cancelled', async () => {
    let booking: object = adminBooking;
    fakeServer({
      'GET /api/admin/events/e1/bookings': () => [200, { event: adminJazz, bookings: [booking] }],
      'POST /api/admin/bookings/b1/cancel': () => {
        booking = { ...adminBooking, ...refund, cancelledBy: 'admin' };
        return [200, { booking }];
      },
    });
    renderApp('/admin/events/e1', admin);
    const card = await screen.findByRole('article', { name: 'Ravi' });
    for (const text of ['ravi@example.com', '2 tickets', '₹1,000', 'TKT-0A1B2C3D4E5F', 'PAY-F5E4D3C2B1A0']) {
      expect(card).toHaveTextContent(text);
    }
    await userEvent.click(within(card).getByRole('button', { name: 'Cancel and refund' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Cancel and refund' }));
    expect(await screen.findByText('RFD-112233445566')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancel and refund' })).not.toBeInTheDocument();
  });

  it('says when nobody has booked, and when the event does not exist', async () => {
    fakeServer({ 'GET /api/admin/events/e1/bookings': () => [200, { event: adminJazz, bookings: [] }] });
    const { unmount } = renderApp('/admin/events/e1', admin);
    expect(await screen.findByText('Nobody has booked this event yet.')).toBeInTheDocument();
    unmount();
    fakeServer({
      'GET /api/admin/events/e1/bookings': () => [404, apiError('NOT_FOUND', 'Event not found.')],
    });
    renderApp('/admin/events/e1', admin);
    expect(await screen.findByRole('alert')).toHaveTextContent('Event not found.');
  });
});

describe('finding a booking by ticket code', () => {
  const search = async (code: string) => {
    await userEvent.type(screen.getByLabelText('Ticket code'), code);
    await userEvent.click(screen.getByRole('button', { name: 'Find booking' }));
  };

  it('shows the booking with its event', async () => {
    fakeServer({ [BY_CODE]: () => [200, { booking: adminBooking }] });
    renderApp('/admin/tickets', admin);
    await search(adminBooking.ticketCode);
    const card = await screen.findByRole('article', { name: 'Ravi' });
    expect(card).toHaveTextContent('Midnight Jazz');
    expect(card).toHaveTextContent('Confirmed');
  });

  it('does not offer to cancel once the event has started', async () => {
    const started = { ...adminBooking, event: { ...adminBooking.event, startsAt: inDays(-1) } };
    fakeServer({ [BY_CODE]: () => [200, { booking: started }] });
    renderApp('/admin/tickets', admin);
    await search(adminBooking.ticketCode);
    const card = await screen.findByRole('article', { name: 'Ravi' });
    expect(within(card).queryByRole('button')).not.toBeInTheDocument();
  });

  it('clears the last result and explains when a code is unknown', async () => {
    fakeServer({
      [BY_CODE]: () => [200, { booking: adminBooking }],
      'GET /api/admin/bookings/by-code/TKT-NOPE': () => [
        404,
        apiError('NOT_FOUND', 'No booking has this ticket code.'),
      ],
    });
    renderApp('/admin/tickets', admin);
    await search(adminBooking.ticketCode);
    await screen.findByRole('article', { name: 'Ravi' });
    await userEvent.clear(screen.getByLabelText('Ticket code'));
    await search('TKT-NOPE');
    expect(await screen.findByRole('alert')).toHaveTextContent('No booking has this ticket code.');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });
});
