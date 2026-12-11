// Retry rules for API reads (React Query). Retry what can recover on its own: no response
// (offline, timeout), 408, 429 and 5xx. Never retry other client errors: a 404 or 401 will
// not fix itself, and retrying them only adds load. A 429 waits as long as the server asks.
const MAX_RETRIES = 2;
const MAX_RETRY_AFTER_MS = 30_000;

type HttpLikeError = { status?: number; retryAfterSeconds?: number } | null | undefined;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= MAX_RETRIES) return false;
  const status = (error as HttpLikeError)?.status;
  return status === undefined || status === 0 || status === 408 || status === 429 || status >= 500;
}

export function retryDelay(attempt: number, error: unknown): number {
  const after = (error as HttpLikeError)?.retryAfterSeconds;
  if (after) return Math.min(after * 1000, MAX_RETRY_AFTER_MS);
  return Math.min(1000 * 2 ** attempt, 10_000);
}
