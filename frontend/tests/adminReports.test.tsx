import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { formatDateTime } from '../src/lib/format';
import { admin, adminBooking, adminJazz, fakeServer, inDays, refund, renderApp } from './support';

const free = {
  ...adminBooking,
  id: 'b2',
  customer: { name: 'Meera', email: 'meera@example.com' },
  ticketCode: 'TKT-FREE',
  totalPrice: 0,
  paymentId: null,
};
const cancelled = {
  ...adminBooking,
  ...refund,
  id: 'b3',
  customer: { name: 'Kiran', email: 'kiran@example.com' },
  cancelledBy: 'user',
};
const gone = { ...adminJazz, id: 'e2', name: 'Called Off', cancelledAt: inDays(0) };
const summary = { ticketsSold: 4, revenue: 1000, refunded: 1000, seatsLeft: 5 };

beforeEach(() => {
  fakeServer({
    'GET /api/admin/summary': () => [200, { summary }],
    'GET /api/admin/events': () => [200, { events: [adminJazz, gone] }],
    'GET /api/admin/bookings': ({ url }) => [
      200,
      { bookings: url.endsWith('status=cancelled') ? [cancelled] : [adminBooking, free] },
    ],
  });
});

const open = async (figure: RegExp) => {
  renderApp('/admin', admin);
  await userEvent.click(await screen.findByRole('link', { name: figure }));
};
const card = (name: string) => screen.findByRole('article', { name });

describe('the figures on the admin page', () => {
  it('"Tickets sold" opens every confirmed booking with its customer', async () => {
    await open(/^Tickets sold/);
    expect(await screen.findByRole('heading', { name: 'Tickets sold' })).toBeInTheDocument();
    const ravi = await card('Ravi');
    for (const text of ['ravi@example.com', 'Midnight Jazz', 'TKT-0A1B2C3D4E5F', 'PAY-F5E4D3C2B1A0']) {
      expect(ravi).toHaveTextContent(text);
    }
    expect(await card('Meera')).toHaveTextContent('TKT-FREE');
  });

  it('"Revenue" opens the paid bookings only', async () => {
    await open(/^Revenue/);
    expect(await card('Ravi')).toHaveTextContent('₹1,000');
    expect(screen.queryByRole('article', { name: 'Meera' })).not.toBeInTheDocument();
  });

  it('"Refunded" opens the cancelled tickets with customer and refund', async () => {
    await open(/^Refunded/);
    const kiran = await card('Kiran');
    for (const text of [
      'kiran@example.com',
      'Cancelled by the customer',
      `Cancelled ${formatDateTime(cancelled.cancelledAt)}`,
      '₹1,000 refunded to PAY-F5E4D3C2B1A0',
      'RFD-112233445566',
    ]) {
      expect(kiran).toHaveTextContent(text);
    }
  });

  it('"Seats left" opens the events that can still be booked', async () => {
    await open(/^Seats left/);
    expect(await screen.findByRole('heading', { name: 'Seats left' })).toBeInTheDocument();
    const event = await card('Midnight Jazz');
    expect(event).toHaveTextContent('5 seats left');
    expect(within(event).getByRole('link', { name: 'Bookings' })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.queryByRole('article', { name: 'Called Off' })).not.toBeInTheDocument(),
    );
  });
});

it('finds bookings by customer, event or any reference', async () => {
  renderApp('/admin/sold', admin);
  await card('Ravi');
  const search = screen.getByLabelText('Search by customer, event or ID');
  for (const [text, found, hidden] of [
    ['MEERA@', 'Meera', 'Ravi'],
    ['pay-f5e4', 'Ravi', 'Meera'],
  ] as const) {
    await userEvent.clear(search);
    await userEvent.type(search, text);
    expect(await card(found)).toBeInTheDocument();
    expect(screen.queryByRole('article', { name: hidden })).not.toBeInTheDocument();
  }
  await userEvent.type(search, 'zzz');
  expect(screen.getByText('No bookings match this search.')).toBeInTheDocument();
});
