import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { formatDateTime } from '../src/lib/format';
import { apiError, booking, fakeServer, inDays, jazz, refund, renderApp, user } from './support';

const cancelButton = { name: 'Cancel booking' };

describe('my bookings page', () => {
  it('lists bookings, with a cancel button only where cancelling is possible', async () => {
    const started = { ...jazz, name: 'Past Show', startsAt: inDays(-2) };
    const cancelled = { ...jazz, name: 'Skipped Show' };
    fakeServer({
      'GET /api/bookings/me': () => [
        200,
        {
          bookings: [
            booking,
            { ...booking, id: 'b2', event: started },
            { ...booking, id: 'b3', event: cancelled, status: 'cancelled', cancelledAt: inDays(0) },
          ],
        },
      ],
    });
    renderApp('/bookings', user);
    const active = await screen.findByRole('article', { name: jazz.name });
    expect(active).toHaveTextContent('2 tickets');
    expect(active).toHaveTextContent('₹1,000');
    expect(within(active).getByRole('button', cancelButton)).toBeEnabled();
    for (const [name, status] of [
      ['Past Show', 'Confirmed'],
      ['Skipped Show', 'Cancelled'],
    ] as const) {
      const ticket = screen.getByRole('article', { name });
      expect(ticket).toHaveTextContent(status);
      expect(within(ticket).queryByRole('button', cancelButton)).not.toBeInTheDocument();
    }
  });

  it('shows the ticket code and payment ID of each booking', async () => {
    const run = { ...jazz, name: 'Free Run' };
    const free = { ...booking, id: 'b2', event: run, ticketCode: 'TKT-FREE', totalPrice: 0, paymentId: null };
    fakeServer({ 'GET /api/bookings/me': () => [200, { bookings: [booking, free] }] });
    renderApp('/bookings', user);

    const paid = within(await screen.findByRole('article', { name: jazz.name }));
    expect(paid.getByText('Ticket code').nextSibling).toHaveTextContent('TKT-0A1B2C3D4E5F');
    expect(paid.getByText('Payment ID').nextSibling).toHaveTextContent('PAY-F5E4D3C2B1A0');

    const unpaid = within(screen.getByRole('article', { name: 'Free Run' }));
    expect(unpaid.getByText('Ticket code').nextSibling).toHaveTextContent('TKT-FREE');
    expect(unpaid.queryByText('Payment ID')).not.toBeInTheDocument();
  });

  it('shows the refund of a cancelled booking, and who cancelled it', async () => {
    const cancelled = { ...booking, ...refund, cancelledBy: 'admin' };
    fakeServer({ 'GET /api/bookings/me': () => [200, { bookings: [cancelled] }] });
    renderApp('/bookings', user);
    const ticket = await screen.findByRole('article', { name: jazz.name });
    expect(ticket).toHaveTextContent('Cancelled by the organiser');
    expect(ticket).toHaveTextContent('₹1,000 refunded to PAY-F5E4D3C2B1A0');
    expect(within(ticket).getByText('Refund ID').nextSibling).toHaveTextContent('RFD-112233445566');
  });

  it('opens a ticket with its QR code and every detail', async () => {
    fakeServer({ 'GET /api/bookings/me': () => [200, { bookings: [booking] }] });
    renderApp('/bookings', user);
    await userEvent.click(await screen.findByRole('button', { name: 'View ticket' }));
    const ticket = screen.getByRole('dialog', { name: jazz.name });
    const code = 'TKT-0A1B2C3D4E5F';
    expect(within(ticket).getByRole('img', { name: `QR code for ${code}` })).toBeInTheDocument();
    for (const text of [
      'Blue Room',
      formatDateTime(jazz.startsAt),
      user.name,
      user.email,
      '2 tickets',
      '₹1,000',
      'Confirmed',
      code,
      'PAY-F5E4D3C2B1A0',
    ]) {
      expect(ticket).toHaveTextContent(text);
    }
    await userEvent.click(within(ticket).getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('has no QR code on a cancelled ticket, only its refund', async () => {
    const cancelled = { ...booking, ...refund, cancelledBy: 'user' };
    fakeServer({ 'GET /api/bookings/me': () => [200, { bookings: [cancelled] }] });
    renderApp('/bookings', user);
    await userEvent.click(await screen.findByRole('button', { name: 'View ticket' }));
    const ticket = screen.getByRole('dialog');
    expect(within(ticket).queryByRole('img')).not.toBeInTheDocument();
    expect(ticket).toHaveTextContent('This ticket is cancelled and can no longer be used.');
    expect(ticket).toHaveTextContent('RFD-112233445566');
  });

  it('cancels after a confirmation', async () => {
    let status = 'confirmed';
    fakeServer({
      'GET /api/bookings/me': () => [200, { bookings: [{ ...booking, status }] }],
      'POST /api/bookings/b1/cancel': () => {
        status = 'cancelled';
        return [200, { booking }];
      },
    });
    renderApp('/bookings', user);
    await userEvent.click(await screen.findByRole('button', cancelButton));
    const dialog = screen.getByRole('dialog');
    expect(status).toBe('confirmed');
    await userEvent.click(within(dialog).getByRole('button', cancelButton));
    expect(await screen.findByText('Cancelled')).toBeInTheDocument();
    expect(screen.queryByRole('button', cancelButton)).not.toBeInTheDocument();
  });

  it('can back out of cancelling, and explains a refusal', async () => {
    fakeServer({
      'GET /api/bookings/me': () => [200, { bookings: [booking] }],
      'POST /api/bookings/b1/cancel': () => [409, apiError('EVENT_STARTED', 'Already started.')],
    });
    renderApp('/bookings', user);
    await userEvent.click(await screen.findByRole('button', cancelButton));
    await userEvent.click(screen.getByRole('button', { name: 'Keep it' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', cancelButton));
    await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', cancelButton));
    expect(await screen.findByRole('alert')).toHaveTextContent('Already started.');
  });

  it('points to the events when there are no bookings', async () => {
    fakeServer({ 'GET /api/bookings/me': () => [200, { bookings: [] }] });
    renderApp('/bookings', user);
    expect(await screen.findByRole('link', { name: 'Browse events' })).toHaveAttribute('href', '/');
  });
});
