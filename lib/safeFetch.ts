export interface SafeFetchError {
  message: string;
  status?: number;
  retryable: boolean;
}

export interface SafeFetchResult<T> {
  ok: boolean;
  data: T | null;
  error: SafeFetchError | null;
  status?: number;
}

interface SafeFetchOptions {
  retries?: number;
  timeoutMs?: number;
  retryDelayMs?: number;
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableStatus(status: number): boolean {
  return status >= 500 || status === 408 || status === 429;
}

function toError(message: string, retryable: boolean, status?: number): SafeFetchError {
  return { message, retryable, status };
}

export async function safeFetchJson<T>(
  input: RequestInfo | URL,
  init?: RequestInit,
  options?: SafeFetchOptions
): Promise<SafeFetchResult<T>> {
  const retries = options?.retries ?? 3;
  const timeoutMs = options?.timeoutMs ?? 5000;
  const retryDelayMs = options?.retryDelayMs ?? 250;

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch(input, { ...init, signal: controller.signal });
      clearTimeout(timeout);

      if (!response.ok) {
        let parsedError = `Request failed (${response.status})`;
        try {
          const payload = (await response.json()) as { error?: string; message?: string };
          parsedError = payload.error || payload.message || parsedError;
        } catch {
          // Response is not JSON; keep fallback message.
        }

        const retryable = isRetryableStatus(response.status);
        if (retryable && attempt < retries) {
          await delay(retryDelayMs * (attempt + 1));
          continue;
        }

        return {
          ok: false,
          data: null,
          error: toError(parsedError, retryable, response.status),
          status: response.status,
        };
      }

      const data = (await response.json()) as T;
      return { ok: true, data, error: null, status: response.status };
    } catch (error: unknown) {
      clearTimeout(timeout);
      const isAbort = error instanceof DOMException && error.name === 'AbortError';
      const message = isAbort ? 'Request timed out' : 'Network request failed';
      const retryable = true;

      if (attempt < retries) {
        await delay(retryDelayMs * (attempt + 1));
        continue;
      }

      return { ok: false, data: null, error: toError(message, retryable) };
    }
  }

  return {
    ok: false,
    data: null,
    error: toError('Unexpected fetch failure', true),
  };
}
