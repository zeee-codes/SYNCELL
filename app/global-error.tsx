'use client';

import { useEffect } from 'react';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Global error boundary caught an error', error);
  }, [error]);

  return (
    <html>
      <body className="bg-slate-950 text-slate-100">
        <main className="mx-auto flex min-h-screen max-w-2xl flex-col items-center justify-center px-4 text-center">
          <h1 className="text-2xl font-semibold">App crashed unexpectedly</h1>
          <p className="mt-2 text-sm text-slate-300">Please reload or retry. This error has been logged.</p>
          <button
            type="button"
            onClick={() => reset()}
            className="mt-6 rounded-xl bg-cyan-400 px-4 py-2 text-sm font-medium text-slate-950"
          >
            Retry app
          </button>
        </main>
      </body>
    </html>
  );
}
