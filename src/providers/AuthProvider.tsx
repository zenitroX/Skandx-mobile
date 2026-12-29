import type { Session, User } from '@supabase/supabase-js';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import { api } from '@/lib/api';
import { parseAuthCallback } from '@/lib/authCallback';
import { signOutEverywhere } from '@/lib/signOut';
import { exchangeCodeOnce, supabase } from '@/lib/supabase';

WebBrowser.maybeCompleteAuthSession();

/** Deep link Supabase redirects to after Google sign-in. Add it to Supabase Auth's allowed redirect URLs. */
export const AUTH_REDIRECT_URL = Linking.createURL('auth/callback');

export interface ProfileMetadata {
  full_name?: string;
  phone?: string | null;
  /** Preferred city or district (shared with the web app). null removes it. */
  city?: string | null;
  /** The website's keys for buying criteria; the older app keys below are only ever cleared. */
  preferredAssetType?: string | null;
  preferredBudget?: string | null;
  preferred_asset_type?: string | null;
  budget?: string | null;
  [key: string]: unknown;
}

interface AuthContextValue {
  session: Session | null;
  user: User | null;
  profile: ProfileMetadata;
  initializing: boolean;
  signIn(email: string, password: string): Promise<void>;
  /** Returns true when a session exists immediately, false when email confirmation is required. */
  signUp(args: { email: string; password: string; fullName: string; phone?: string }): Promise<boolean>;
  signInWithGoogle(): Promise<boolean>;
  resetPassword(email: string): Promise<void>;
  updateProfile(data: ProfileMetadata): Promise<void>;
  signOut(): Promise<void>;
  /** Permanently deletes the account on the server, then signs this phone out. */
  deleteAccount(): Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [initializing, setInitializing] = useState(true);

  useEffect(() => {
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      setSession(data.session);
      setInitializing(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => setSession(next));
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      session,
      user: session?.user ?? null,
      profile: (session?.user?.user_metadata ?? {}) as ProfileMetadata,
      initializing,

      async signIn(email, password) {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) throw error;
      },

      async signUp({ email, password, fullName, phone }) {
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          // The website reads `name`, older app builds `full_name`: write both.
          options: { data: { name: fullName.trim(), full_name: fullName.trim(), phone: phone?.trim() || undefined } },
        });
        if (error) throw error;
        return !!data.session;
      },

      async signInWithGoogle() {
        const { data, error } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: { redirectTo: AUTH_REDIRECT_URL, skipBrowserRedirect: true },
        });
        if (error) throw error;
        if (!data?.url) throw new Error('Could not start Google sign-in.');

        const result = await WebBrowser.openAuthSessionAsync(data.url, AUTH_REDIRECT_URL);
        if (result.type !== 'success') return false;

        const { code, flowId, error: callbackError } = parseAuthCallback(result.url);
        if (callbackError) throw new Error(callbackError);
        if (!code) throw new Error('Google sign-in did not return a code.');
        // Shared with the auth/callback route, which can receive the same link on Android.
        await exchangeCodeOnce(code, flowId);
        return true;
      },

      async resetPassword(email) {
        // The email link opens the app (com.skandaxis.app://auth/reset-password?code=…), which sets the new password.
        // Supabase only redirects to URLs on its Auth allow list; otherwise it falls back to the Site URL.
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: Linking.createURL('auth/reset-password'),
        });
        if (error) throw error;
      },

      async updateProfile(data) {
        const { data: res, error } = await supabase.auth.updateUser({ data });
        if (error) throw error;
        // Only for the account that asked: another one may have signed in while this was saving.
        const { user } = res;
        if (user) setSession((now) => (now?.user.id === user.id ? { ...now, user } : now));
      },

      async signOut() {
        await signOutEverywhere(supabase.auth);
      },

      async deleteAccount() {
        // getSession refreshes an expired token first.
        const { data } = await supabase.auth.getSession();
        if (!data.session) throw new Error('Please sign in again.');
        await api.deleteAccount(data.session.access_token);
        // The server has ended every session; clear the one saved on this phone.
        await supabase.auth.signOut({ scope: 'local' });
      },
    }),
    [session, initializing],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
