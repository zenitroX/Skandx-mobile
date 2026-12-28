jest.mock('react-native', () => ({ Platform: { OS: 'android' } }));
jest.mock('expo-crypto', () => {
  const { webcrypto } = jest.requireActual('node:crypto');
  return {
    digest: (algorithm: string, data: BufferSource) => webcrypto.subtle.digest(algorithm, data),
    getRandomValues: (array: Uint32Array) => webcrypto.getRandomValues(array),
  };
});

it('lets supabase-js send a SHA-256 PKCE challenge on a runtime without WebCrypto', async () => {
  Object.defineProperty(globalThis, 'crypto', { value: undefined, configurable: true, writable: true });
  jest.requireActual('./webcrypto');
  const { generatePKCEChallenge } = jest.requireActual('@supabase/auth-js/dist/main/lib/helpers');

  // The verifier and challenge from RFC 7636, appendix B.
  await expect(generatePKCEChallenge('dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk')).resolves.toBe(
    'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM',
  );
});
