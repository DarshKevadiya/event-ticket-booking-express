import type { ReactNode } from 'react';

export function Alert({ children }: { children: ReactNode }) {
  return (
    <div role="alert" className="rounded-lg bg-danger/10 px-4 py-3 text-danger">
      {children}
    </div>
  );
}
