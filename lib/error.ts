export function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string' && error.trim()) return error.trim();

  if (error && typeof error === 'object') {
    const payload = error as Record<string, unknown>;
    const message = payload.message;
    if (typeof message === 'string' && message.trim()) return message.trim();

    const fallback = payload.error;
    if (typeof fallback === 'string' && fallback.trim()) return fallback.trim();

    const details = payload.details;
    if (typeof details === 'string' && details.trim()) return details.trim();
  }

  return 'Unexpected error';
}

