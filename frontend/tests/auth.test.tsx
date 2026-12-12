import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { apiError, fakeServer, jazz, renderApp, user } from './support';

const events = () => [200, { events: [jazz] }] as [number, unknown];

describe('authentication', () => {
  it('sends a visitor to login and then back to the page they wanted', async () => {
    const calls = fakeServer({
      'POST /api/auth/login': () => [200, { token: 'tok', user }],
      'GET /api/bookings/me': () => [200, { bookings: [] }],
    });
    renderApp('/bookings', null);
    await userEvent.type(screen.getByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Password'), 'secret-123');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('heading', { name: 'My bookings' })).toBeInTheDocument();
    expect(calls[0]!.body).toEqual({ email: user.email, password: 'secret-123' });
  });

  it('shows why a login failed', async () => {
    fakeServer({
      'POST /api/auth/login': () => [401, apiError('UNAUTHORIZED', 'Incorrect email or password.')],
    });
    renderApp('/login', null);
    await userEvent.type(screen.getByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Password'), 'wrong');
    await userEvent.click(screen.getByRole('button', { name: 'Log in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Incorrect email or password.');
  });

  it('registers and opens the events page', async () => {
    fakeServer({
      'POST /api/auth/register': () => [201, { token: 'tok', user }],
      'GET /api/events': events,
    });
    renderApp('/register', null);
    await userEvent.type(screen.getByLabelText('Name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Password'), 'secret-123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByRole('heading', { name: jazz.name })).toBeInTheDocument();
  });

  it('puts a server validation message on the field it belongs to', async () => {
    const message = 'Password is too long.';
    fakeServer({
      'POST /api/auth/register': () => [400, apiError('VALIDATION_ERROR', message, { password: message })],
    });
    renderApp('/register', null);
    await userEvent.type(screen.getByLabelText('Name'), 'Asha');
    await userEvent.type(screen.getByLabelText('Email'), user.email);
    await userEvent.type(screen.getByLabelText('Password'), 'secret-123');
    await userEvent.click(screen.getByRole('button', { name: 'Create account' }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.getByLabelText('Password')).toBeInvalid();
  });

  it('logs out', async () => {
    fakeServer({ 'GET /api/events': events });
    renderApp('/', user);
    await userEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
    expect(localStorage.getItem('session')).toBeNull();
  });

  it('returns to login when the session has expired', async () => {
    fakeServer({ 'GET /api/events': () => [401, apiError('UNAUTHORIZED', 'Expired.')] });
    renderApp('/', user);
    expect(await screen.findByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });

  it('ignores a damaged saved session', () => {
    localStorage.setItem('session', '{broken');
    renderApp('/', null);
    expect(screen.getByRole('button', { name: 'Log in' })).toBeInTheDocument();
  });
});
