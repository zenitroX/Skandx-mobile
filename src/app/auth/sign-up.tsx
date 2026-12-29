import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthField } from '@/components/AuthField';
import { PrivacyLink } from '@/components/PrivacyLink';
import { useCloseWhenSignedIn } from '@/hooks/useCloseWhenSignedIn';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { fonts } from '@/lib/typography';
import { parsePhone } from '@/lib/phone';
import { useAuth } from '@/providers/AuthProvider';

export default function SignUpScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  useCloseWhenSignedIn();

  async function handleSignUp() {
    setError(null);
    if (!name.trim()) { setError('Enter your full name.'); return; }
    if (!email.trim() || !password) { setError('Enter your email and a password.'); return; }
    if (phone.trim()) {
      const parsed = parsePhone(phone);
      if (!parsed.valid) { setError(parsed.error ?? 'Invalid phone number.'); return; }
    }
    setLoading(true);
    try {
      const hasSession = await signUp({ email: email.trim(), password, fullName: name.trim(), phone: phone.trim() || undefined });
      // With a session the screen closes itself; without one the email must be confirmed first.
      if (!hasSession) setSuccess(true);
    } catch (e: any) {
      setError(e.message ?? 'Registration failed.');
    } finally {
      setLoading(false);
    }
  }

  if (success) {
    return (
      <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
        <View style={styles.successBox}>
          <Text style={styles.successTitle}>Check your email</Text>
          <Text style={styles.successText}>We sent a confirmation link to {email}. Click it to activate your account.</Text>
          <TouchableOpacity onPress={() => router.replace('/auth/sign-in')} style={styles.primaryBtn}>
            <Text style={styles.primaryText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Sign up</Text>
          <Text style={styles.sub}>Create an account to save properties and talk to an advisor.</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <AuthField label="Name" placeholder="Enter your full name" value={name} onChangeText={setName} autoCapitalize="words" />
          <AuthField
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <AuthField label="Phone (optional)" placeholder="Enter your phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <AuthField
            label="Password"
            placeholder="At least 6 characters"
            value={password}
            onChangeText={setPassword}
            secure
          />

          <PrivacyLink>By signing up, you agree that we use these details to run your account.</PrivacyLink>

          <TouchableOpacity
            style={[styles.primaryBtn, styles.topGap, loading && styles.disabled]}
            onPress={handleSignUp}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Sign up</Text>}
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/auth/sign-in')}>
              <Text style={styles.footerLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  inner: { flexGrow: 1, padding: 24, paddingTop: 48, paddingBottom: 32 },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 28, lineHeight: 20 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 12, marginBottom: 16, fontSize: 13 },
  topGap: { marginTop: 8 },
  primaryBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: colors.onPrimary, fontSize: 16, fontFamily: fonts.sansSemi },
  disabled: { opacity: 0.6 },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 'auto', paddingTop: 32 },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { color: colors.primary, fontSize: 14, fontFamily: fonts.sansSemi },
  successBox: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  successTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.textPrimary, marginBottom: 10 },
  successText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 20 },
});
