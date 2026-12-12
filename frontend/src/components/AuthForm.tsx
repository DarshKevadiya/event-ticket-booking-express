import { type FormEvent, type ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router';
import type { Session } from '../api/types';
import { useSession } from '../auth/session';
import { useSubmit } from '../lib/hooks';
import { Alert } from './Alert';
import { Button } from './Button';
import { Logo } from './Logo';

interface AuthFormProps {
  title: string;
  submitLabel: string;
  authenticate: () => Promise<Session>;
  footer: ReactNode;
  children: (fieldErrors: Record<string, string>) => ReactNode;
}

/** Shared frame of the login and registration pages. */
export function AuthForm({ title, submitLabel, authenticate, footer, children }: AuthFormProps) {
  const { user, logIn } = useSession();
  const { state } = useLocation();
  const { submit, submitting, message, fields } = useSubmit(async () => {
    logIn(await authenticate());
  });

  // Also runs right after a successful login, and leads back to the page they wanted.
  if (user) return <Navigate to={state?.from ?? '/'} replace />;

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    void submit();
  }

  return (
    <div className="grid min-h-screen bg-ink lg:grid-cols-2">
      <div className="flex flex-col justify-between gap-8 p-6 text-white sm:p-10">
        <Logo />
        <p className="max-w-md font-display text-4xl leading-[1.05] font-extrabold text-balance sm:text-6xl lg:pb-10">
          Good seats go to people who book them.
        </p>
      </div>
      <main className="flex items-center rounded-t-3xl bg-paper p-6 sm:p-10 lg:rounded-none lg:rounded-l-3xl">
        <form onSubmit={handleSubmit} className="mx-auto w-full max-w-sm space-y-4">
          <h1 className="text-3xl font-bold">{title}</h1>
          {children(fields)}
          {message && <Alert>{message}</Alert>}
          <Button type="submit" disabled={submitting} className="w-full">
            {submitLabel}
          </Button>
          <p className="text-ink-soft">{footer}</p>
        </form>
      </main>
    </div>
  );
}
