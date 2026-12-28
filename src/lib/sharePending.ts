/**
 * Runs `start` for `key` unless a call for that key is still pending, and shares its result. The entry is
 * forgotten once the call settles, so a later call starts again.
 */
export function sharePending<T>(pending: Map<string, Promise<T>>, key: string, start: () => Promise<T>): Promise<T> {
  const existing = pending.get(key);
  if (existing) return existing;
  const next = start();
  pending.set(key, next);
  const forget = () => {
    pending.delete(key);
  };
  next.then(forget, forget);
  return next;
}
