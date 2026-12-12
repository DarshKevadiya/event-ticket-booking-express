import { Alert } from './Alert';

/** What a page shows while its data is missing: an error with a retry, or a placeholder. */
export function LoadState({ error, onRetry }: { error?: string; onRetry: () => void }) {
  if (error) {
    return (
      <Alert>
        {error}{' '}
        <button type="button" onClick={onRetry} className="font-semibold underline">
          Try again
        </button>
      </Alert>
    );
  }
  return (
    <div aria-busy="true" aria-label="Loading" className="space-y-3">
      {[1, 2, 3].map((row) => (
        <div key={row} className="ticket h-32 animate-pulse rounded-xl bg-white motion-reduce:animate-none" />
      ))}
    </div>
  );
}
