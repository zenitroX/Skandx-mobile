// Must be imported first in the root layout, before any 3D code loads.
//
// three's CommonJS build (used by react-three/fiber/native under Metro) calls
// process.emitWarning() while it loads. React Native's process shim has no such function,
// so the import throws "undefined is not a function" and the intro screen never renders.
// This only silences three's deprecation notice; it does not change any behaviour.

type ProcessShim = { env?: Record<string, string | undefined>; emitWarning?: (...args: unknown[]) => void };

const g = globalThis as unknown as { process?: ProcessShim };
g.process = g.process ?? {};
if (typeof g.process.emitWarning !== 'function') {
  g.process.emitWarning = () => {};
}
