import type { ReactNode } from 'react';
import { useSubmit } from '../lib/hooks';
import { Alert } from './Alert';
import { Button } from './Button';
import { Dialog } from './Dialog';

interface ConfirmDialogProps {
  title: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
  children: ReactNode;
}

/** Asks before an action that cannot be undone. */
export function ConfirmDialog({
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const { submit, submitting, message } = useSubmit(onConfirm);
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="mt-3 space-y-4">
        <p className="text-ink-soft">{children}</p>
        {message && <Alert>{message}</Alert>}
        <div className="flex flex-wrap justify-end gap-3 pt-2">
          <Button variant="secondary" onClick={onClose}>
            Keep it
          </Button>
          <Button variant="danger" disabled={submitting} onClick={submit}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
