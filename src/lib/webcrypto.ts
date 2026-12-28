// React Native has no WebCrypto. Without it supabase-js sends the PKCE secret itself when Google
// sign-in starts ("plain"), and can build that secret with Math.random. expo-crypto fills the gap.
import { type CryptoDigestAlgorithm, digest, getRandomValues } from 'expo-crypto';
import { Platform } from 'react-native';

// Browsers have their own, and theirs is read-only.
if (Platform.OS !== 'web') {
  const webCrypto: { getRandomValues?: unknown; subtle?: unknown } = globalThis.crypto ?? {};
  webCrypto.getRandomValues ??= getRandomValues;
  // supabase-js passes 'SHA-256', which is the value of CryptoDigestAlgorithm.SHA256.
  webCrypto.subtle ??= {
    digest: (algorithm: CryptoDigestAlgorithm, data: BufferSource) => digest(algorithm, data),
  };
  if (!globalThis.crypto) Object.assign(globalThis, { crypto: webCrypto });
}
