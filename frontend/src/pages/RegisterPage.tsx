import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { useSession } from '../auth/session';
import { AuthForm } from '../components/AuthForm';
import { InputField } from '../components/Field';

export function RegisterPage() {
  const { api } = useSession();
  const { state } = useLocation();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  return (
    <AuthForm
      title="Create your account"
      submitLabel="Create account"
      authenticate={() => api.register({ name, email, password })}
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={state} className="font-semibold text-ink underline">
            Log in
          </Link>
        </>
      }
    >
      {(errors) => (
        <>
          <InputField
            label="Name"
            autoComplete="name"
            required
            maxLength={100}
            error={errors.name}
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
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
            autoComplete="new-password"
            required
            minLength={8}
            hint="At least 8 characters."
            error={errors.password}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
        </>
      )}
    </AuthForm>
  );
}
