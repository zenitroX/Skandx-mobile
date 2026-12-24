// Advisor request rules, kept free of React Native so they run in Jest: the message limit and
// the text shown when sending a request fails.

export const MESSAGE_MAX = 1000;

/** Shown for HTTP 409: the backend allows one open request per user per property. */
export const DUPLICATE_REQUEST_MESSAGE =
  'You already have an open request for this property. See Profile → Requests.';

/** User-facing text for a failed submit. */
export function enquiryErrorMessage(err: unknown): string {
  const e = err as { status?: number; message?: string; retryAfterSeconds?: number } | null;
  switch (e?.status) {
    case 409:
      return DUPLICATE_REQUEST_MESSAGE;
    case 429:
      return `Too many requests. Try again in ${e.retryAfterSeconds ?? 60} seconds.`;
    case 401:
      return 'Your session has expired. Please sign in again.';
    default:
      // Network failures (status 0) and 400s already carry a readable message.
      return e?.message || "Couldn't send your enquiry. Please try again.";
  }
}
