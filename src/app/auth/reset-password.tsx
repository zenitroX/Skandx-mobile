// Deep-link target for the password reset email: skandx://auth/reset-password?code=…
// With the PKCE flow Supabase sends a one-time code here. Exchanging it signs the user in
// with a recovery session, which can then set a new password without leaving the app.
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthField } from '@/components/AuthField';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { linkErrorMessage } from '@/lib/authCallback';
import { MIN_PASSWORD_LENGTH, validateNewPassword } from '@/lib/password';
import { supabase } from '@/lib/supabase';
import { fonts } from '@/lib/typography';

type Param = string | string[] | undefined;

// A code can be exchanged only once. Remounts (and React's doubled effects in development)
// reuse the first exchange instead of sending a second one that Supabase would reject.
const exchanges = new Map<string, Promise<void>>();

function exchangeOnce(code: string): Promise<void> {
  let pending = exchanges.get(code);
  if (!pending) {
    pending = supabase.auth.exchangeCodeForSession(code).then(({ error }) => {
      if (error) throw error;
    });
    exchanges.set(code, pending);
  }
  return pending;
}

function firstParam(value: Param): string | undefined {
  const v = Array.isArray(value) ? value[0] : value;
  return v ? v.replace(/\+/g, ' ') : undefined;
}

function messageOf(e: unknown, fallback: string): string {
  return e instanceof Error && e.message ? e.message : fallback;
}

export default function ResetPasswordScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const params = useLocalSearchParams<{ code?: Param; error?: Param; error_code?: Param; error_description?: Param }>();
  const code = Array.isArray(params.code) ? params.code[0] : params.code;
  const errorCode = firstParam(params.error_code) ?? firstParam(params.error);
  const paramError = errorCode || firstParam(params.error_description)
    ? linkErrorMessage(errorCode, 'This reset link is invalid or has expired.')
    : undefined;

  const [exchangeError, setExchangeError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!code || paramError) return;
    let active = true;
    exchangeOnce(code).then(
      () => { if (active) setReady(true); },
      (e: unknown) => { if (active) setExchangeError(messageOf(e, 'This reset link is invalid or has expired.')); },
    );
    return () => { active = false; };
  }, [code, paramError]);

  const linkError = paramError ?? exchangeError ?? (code ? null : 'This reset link is incomplete.');

  async function handleSave() {
    if (saving) return;
    const problem = validateNewPassword(password, confirm);
    if (problem) { setFormError(problem); return; }
    setFormError(null);
    setSaving(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setDone(true);
    } catch (e) {
      // Keep both fields filled so the user can fix and retry.
      setFormError(messageOf(e, 'Could not update your password. Try again.'));
    } finally {
      setSaving(false);
    }
  }

  if (done) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Text style={styles.title}>Password updated</Text>
          <Text style={styles.body}>You&apos;re signed in with your new password.</Text>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.wide]}
            onPress={() => router.replace('/(tabs)/')}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Continue</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (linkError) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <Text style={styles.title}>This link didn&apos;t work</Text>
          <Text style={styles.body}>{linkError}</Text>
          <Text style={styles.hint}>
            Reset links work once and expire. Open the newest email on this phone, or ask for a new link.
          </Text>
          <TouchableOpacity
            style={[styles.primaryBtn, styles.wide]}
            onPress={() => router.replace('/auth/forgot-password')}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            <Text style={styles.primaryText}>Request a new link</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => router.replace('/auth/sign-in')} accessibilityRole="button" style={styles.linkBtn}>
            <Text style={styles.linkText}>Back to sign in</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  if (!ready) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.primary} size="large" />
          <Text style={styles.body}>Checking your reset link…</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Set a new password</Text>
          <Text style={styles.sub}>Use at least {MIN_PASSWORD_LENGTH} characters.</Text>

          {formError && <Text style={styles.error} accessibilityRole="alert">{formError}</Text>}

          <AuthField
            label="New password"
            placeholder={`At least ${MIN_PASSWORD_LENGTH} characters`}
            value={password}
            onChangeText={setPassword}
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
          />
          <AuthField
            label="Confirm password"
            placeholder="Type it again"
            value={confirm}
            onChangeText={setConfirm}
            secure
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />

          <TouchableOpacity
            style={[styles.primaryBtn, styles.topGap, saving && styles.disabled]}
            onPress={handleSave}
            disabled={saving}
            activeOpacity={0.85}
            accessibilityRole="button"
          >
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Save password</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  inner: { flexGrow: 1, padding: 24, paddingTop: 56, paddingBottom: 32 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 32 },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  hint: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 20, color: colors.textTertiary, textAlign: 'center' },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 12, marginBottom: 16, fontSize: 13 },
  topGap: { marginTop: 8 },
  wide: { alignSelf: 'stretch', marginTop: 12 },
  primaryBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: colors.onPrimary, fontSize: 16, fontFamily: fonts.sansSemi },
  disabled: { opacity: 0.6 },
  linkBtn: { paddingVertical: 8 },
  linkText: { color: colors.primary, fontSize: 14, fontFamily: fonts.sansSemi },
});
