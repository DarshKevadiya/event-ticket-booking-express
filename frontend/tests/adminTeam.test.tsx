import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { User } from '../src/api/types';
import { admin, apiError, fakeServer, renderApp } from './support';

const ravi: User = { id: 'u2', name: 'Ravi', email: 'ravi@example.com', role: 'admin' };
const row = (name: string) => screen.findByRole('listitem', { name });

describe('admins page', () => {
  it('adds and removes admins, but never yourself', async () => {
    let admins = [admin];
    const calls = fakeServer({
      'GET /api/admin/admins': () => [200, { admins }],
      'POST /api/admin/admins': () => {
        admins = [admin, ravi];
        return [201, { admin: ravi }];
      },
      'DELETE /api/admin/admins/u2': () => {
        admins = [admin];
        return [204];
      },
    });
    renderApp('/admin/team', admin);
    expect(within(await row('Boss')).queryByRole('button')).not.toBeInTheDocument();

    await userEvent.type(screen.getByLabelText('Email of a registered user'), ravi.email);
    await userEvent.click(screen.getByRole('button', { name: 'Add admin' }));
    expect(calls.find((call) => call.method === 'POST')!.body).toEqual({ email: ravi.email });

    await userEvent.click(within(await row('Ravi')).getByRole('button', { name: 'Remove' }));
    const dialog = within(screen.getByRole('dialog'));
    await userEvent.click(dialog.getByRole('button', { name: 'Remove admin' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Ravi is no longer an admin.');
    expect(screen.queryByRole('listitem', { name: 'Ravi' })).not.toBeInTheDocument();
  });

  it('explains why someone cannot be added', async () => {
    fakeServer({
      'GET /api/admin/admins': () => [200, { admins: [admin] }],
      'POST /api/admin/admins': () => [404, apiError('NOT_FOUND', 'Ask them to register first.')],
    });
    renderApp('/admin/team', admin);
    await userEvent.type(screen.getByLabelText('Email of a registered user'), 'x@example.com');
    await userEvent.click(screen.getByRole('button', { name: 'Add admin' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ask them to register first.');
  });
});
