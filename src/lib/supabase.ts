import 'react-native-url-polyfill/auto';
import './webcrypto';
import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { AppState, Platform } from 'react-native';

import { config } from './config';
import { sharePending } from './sharePending';

// SecureStore warns above ~2 KB per value and a Supabase session can exceed that,
// so values are split across several keys.
const CHUNK_SIZE = 1800;

export const chunkedSecureStorage = {
  async getItem(key: string): Promise<string | null> {
    const countRaw = await SecureStore.getItemAsync(`${key}__n`);
    if (countRaw === null) return SecureStore.getItemAsync(key);
    const count = Number(countRaw);
    if (!Number.isInteger(count) || count <= 0) return null;
    const parts: string[] = [];
    for (let i = 0; i < count; i++) {
      const part = await SecureStore.getItemAsync(`${key}__${i}`);
      if (part === null) return null;
      parts.push(part);
    }
    return parts.join('');
  },
  async setItem(key: string, value: string): Promise<void> {
    if (!value) {
      await chunkedSecureStorage.removeItem(key);
      return;
    }
    const prevRaw = await SecureStore.getItemAsync(`${key}__n`);
    const prevCount = Number.isInteger(Number(prevRaw)) ? Number(prevRaw) : 0;
    const count = Math.ceil(value.length / CHUNK_SIZE);
    // Write new chunks and count before removing old trailing chunks so an interrupted write keeps a valid session.
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${key}__${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    }
    await SecureStore.setItemAsync(`${key}__n`, String(count));
    await SecureStore.deleteItemAsync(key);
    for (let i = count; i < prevCount; i++) {
      await SecureStore.deleteItemAsync(`${key}__${i}`);
    }
  },
  async removeItem(key: string): Promise<void> {
    const countRaw = await SecureStore.getItemAsync(`${key}__n`);
    const count = Number(countRaw ?? 0);
    if (Number.isInteger(count) && count > 0) {
      for (let i = 0; i < count; i++) await SecureStore.deleteItemAsync(`${key}__${i}`);
    }
    await SecureStore.deleteItemAsync(`${key}__n`);
    await SecureStore.deleteItemAsync(key);
  },
};

// Placeholders keep createClient from throwing when env is missing; the app shows a config error instead.
export const supabase = createClient(
  config.supabaseUrl || 'https://missing-config.invalid',
  config.supabaseAnonKey || 'missing-anon-key',
  {
    auth: {
      storage: Platform.OS === 'web' ? undefined : chunkedSecureStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: 'pkce',
      // Links come back naming the sign-in or reset they belong to. Supabase's redirect allow list must
      // end in a wildcard (com.skandaxis.app://auth/**), because this adds a query parameter.
      experimental: { appendPkceFlowIdToRedirects: true },
    },
  },
);

const NOT_FROM_THIS_PHONE = 'This link has been used, or was not started on this phone. Please try again.';

/**
 * Trades a link's code for a session, only when the link names a sign-in or reset started on this phone.
 * Without a flow id Supabase would use up the newest pending one, so a made-up link could break it.
 */
async function exchange(code: string, flowId: string | undefined): Promise<void> {
  if (!flowId) throw new Error(NOT_FROM_THIS_PHONE);
  const { error } = await supabase.auth.exchangeCodeForSession(code, { flowId });
  // Supabase's own text for this one is written for developers.
  if (error?.name === 'AuthPKCECodeVerifierMissingError') throw new Error(NOT_FROM_THIS_PHONE);
  if (error) throw error;
}

const codeExchanges = new Map<string, Promise<void>>();

/**
 * Exchanges a Google sign-in (PKCE) code for a session exactly once. On Android the redirect
 * reaches both the auth session and the auth/callback route; a code can only be used once.
 */
export function exchangeCodeOnce(code: string, flowId: string | undefined): Promise<void> {
  let pending = codeExchanges.get(code);
  if (!pending) {
    pending = exchange(code, flowId);
    codeExchanges.set(code, pending);
  }
  return pending;
}

const recoveryExchanges = new Map<string, Promise<void>>();

/**
 * Exchanges a password-reset code for a recovery session. Only a call still in flight is shared, so opening a
 * used link again asks the server, which refuses it. (exchangeCodeOnce keeps settled codes for Google sign-in.)
 */
export function exchangeRecoveryCode(code: string, flowId: string | undefined): Promise<void> {
  return sharePending(recoveryExchanges, code, () => exchange(code, flowId));
}

// Refresh tokens only while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
