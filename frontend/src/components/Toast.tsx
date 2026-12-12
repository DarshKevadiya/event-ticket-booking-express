import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from 'react';

const VISIBLE_MS = 5000;
const ToastContext = createContext<(message: string) => void>(() => {});

/** Returns a function that shows a short confirmation at the bottom of the screen. */
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  // Wrapped in an object so that repeating a message still restarts the timer.
  const [toast, setToast] = useState<{ message: string } | null>(null);
  const showToast = useCallback((message: string) => setToast({ message }), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  return (
    <ToastContext value={showToast}>
      {children}
      {toast && (
        <p
          role="status"
          className="fixed inset-x-4 bottom-6 z-10 mx-auto w-fit max-w-md rounded-lg bg-ink px-5 py-3 font-medium text-white shadow-xl"
        >
          {toast.message}
        </p>
      )}
    </ToastContext>
  );
}
