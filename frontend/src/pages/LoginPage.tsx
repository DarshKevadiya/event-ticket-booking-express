import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useSession } from '../auth/session';
import { AuthForm } from '../components/AuthForm';
import { InputField } from '../components/Field';

export function LoginPage() {
  const { api } = useSession();
  const { state } = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <AuthForm
      title="Log in"
      submitLabel="Log in"
      authenticate={() => api.login({ email, password })}
      footer={
        <>
          New here?{' '}
          <Link to="/register" state={state} className="font-semibold text-ink underline">
            Create an account
          </Link>
        </>
      }
    >
      {(errors) => (
        <>
          <InputField
            label="Email"
            type="email"
            autoComplete="email"
            required
            error={errors.email}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <InputField
            label="Password"
            type="password"
            autoComplete="current-password"
            required
            error={errors.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </>
      )}
    </AuthForm>
  );
}
