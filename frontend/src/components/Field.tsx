import { type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, useId } from 'react';

const CONTROL =
  'mt-1 block h-11 w-full min-w-0 rounded-lg border border-line bg-white px-3 text-ink placeholder:text-ink-soft/70 aria-invalid:border-danger';

interface FieldProps {
  label: string;
  error?: string;
  hint?: string;
}

type InputFieldProps = FieldProps & InputHTMLAttributes<HTMLInputElement>;

export function InputField({ label, error, hint, className = '', ...input }: InputFieldProps) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        className={CONTROL}
        aria-invalid={error ? true : undefined}
        aria-describedby={note && `${id}-note`}
        {...input}
      />
      {note && (
        <p id={`${id}-note`} className={`mt-1 text-sm ${error ? 'text-danger' : 'text-ink-soft'}`}>
          {note}
        </p>
      )}
    </div>
  );
}

type SelectFieldProps = SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  children: ReactNode;
};

export function SelectField({ label, children, ...select }: SelectFieldProps) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <select id={id} className={CONTROL} {...select}>
        {children}
      </select>
    </div>
  );
}
