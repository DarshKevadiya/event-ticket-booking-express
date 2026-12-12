import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';

/** The current time, refreshed regularly so events "start" while the page is open. */
export function useNow(refreshMs = 15_000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), refreshMs);
    return () => clearInterval(timer);
  }, [refreshMs]);
  return now;
}

/** Follows `value`, but only after it has stopped changing for `delayMs`. */
export function useDebounced<T>(value: T, delayMs = 300): T {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delayMs);
    return () => clearTimeout(timer);
  }, [value, delayMs]);
  return settled;
}

/**
 * Loads data when the page opens and whenever `load` changes (wrap it in useCallback).
 * Earlier data stays visible while new data loads, and late answers are dropped.
 */
export function useLoad<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string>();
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let outdated = false;
    load().then(
      (result) => {
        if (outdated) return;
        setData(result);
        setError(undefined);
      },
      (reason: Error) => {
        if (!outdated) setError(reason.message);
      },
    );
    return () => {
      outdated = true;
    };
  }, [load, version]);

  const reload = useCallback(() => setVersion((current) => current + 1), []);
  return { data, error, reload };
}

/** Tracks a form submission: whether it is running, and why it failed. */
export function useSubmit(action: () => Promise<void>) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<ApiError>();

  async function submit() {
    setSubmitting(true);
    setError(undefined);
    try {
      await action();
    } catch (reason) {
      if (!(reason instanceof ApiError)) throw reason;
      setError(reason);
    } finally {
      setSubmitting(false);
    }
  }

  const fields = error?.fields ?? {};
  // A problem shown next to its field is not repeated above the form.
  const message = Object.keys(fields).length > 0 ? undefined : error?.message;
  return { submit, submitting, message, fields };
}
