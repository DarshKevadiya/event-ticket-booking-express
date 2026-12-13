import type { ButtonHTMLAttributes } from 'react';
import { Link, type LinkProps } from 'react-router';

const SHAPE = 'min-h-11 rounded-lg px-4 font-semibold whitespace-nowrap transition';

const VARIANTS = {
  primary: 'bg-marigold text-ink enabled:hover:bg-marigold-deep',
  secondary: 'bg-white text-ink ring-1 ring-inset ring-line enabled:hover:ring-ink',
  danger: 'bg-danger text-white enabled:hover:brightness-90',
  quietDanger: 'text-danger ring-1 ring-inset ring-line enabled:hover:ring-danger',
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
}

export function Button({ variant = 'primary', className = '', ...props }: ButtonProps) {
  return (
    <button
      type="button"
      className={`${SHAPE} disabled:bg-line/60 disabled:text-ink-soft disabled:ring-0 ${VARIANTS[variant]} ${className}`}
      {...props}
    />
  );
}

/** A link that looks like a secondary button. */
export function ButtonLink(props: LinkProps) {
  return (
    <Link
      className={`${SHAPE} inline-flex items-center bg-white ring-1 ring-line ring-inset hover:ring-ink`}
      {...props}
    />
  );
}
