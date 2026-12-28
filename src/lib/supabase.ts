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
    },
  },
);

const codeExchanges = new Map<string, Promise<void>>();

/**
 * Exchanges a Google sign-in (PKCE) code for a session exactly once. On Android the redirect
 * reaches both the auth session and the auth/callback route; a code can only be used once.
 */
export function exchangeCodeOnce(code: string): Promise<void> {
  let pending = codeExchanges.get(code);
  if (!pending) {
    pending = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) throw error;
    });
    codeExchanges.set(code, pending);
  }
  return pending;
}

const recoveryExchanges = new Map<string, Promise<void>>();

/**
 * Exchanges a password-reset code for a recovery session. Only a call still in flight is shared, so opening a
 * used link again asks the server, which refuses it. (exchangeCodeOnce keeps settled codes for Google sign-in.)
 */
export function exchangeRecoveryCode(code: string): Promise<void> {
  return sharePending(recoveryExchanges, code, async () => {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) throw error;
  });
}

// Refresh tokens only while the app is in the foreground.
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
