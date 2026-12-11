// Guarantees a single live GL context. A 3D view asks for the slot before mounting its canvas and
// gives it back on unmount; anyone else waits. The intro sits above the home screen in the stack,
// so without this the home 3D scene and the intro X would each hold a context at the same time.
import { useEffect, useSyncExternalStore } from 'react';

let owner: string | null = null;
const queue: string[] = [];
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

function request(id: string) {
  if (owner === id || queue.includes(id)) return;
  if (owner === null) owner = id;
  else queue.push(id);
  emit();
}

function release(id: string) {
  const i = queue.indexOf(id);
  if (i >= 0) queue.splice(i, 1);
  if (owner === id) owner = queue.shift() ?? null;
  emit();
}

/**
 * Returns true while `id` owns the GL slot. Pass enabled=false to give it up early
 * (for example when the intro swaps its 3D X for the flat wordmark).
 */
export function useGLSlot(id: string, enabled = true): boolean {
  useEffect(() => {
    if (!enabled) return;
    request(id);
    return () => release(id);
  }, [id, enabled]);
  const current = useSyncExternalStore(subscribe, () => owner, () => owner);
  return enabled && current === id;
}

/** For tests. */
export const __glSlot = { request, release, owner: () => owner, reset: () => { owner = null; queue.length = 0; } };
