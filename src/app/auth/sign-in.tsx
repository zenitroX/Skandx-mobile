import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AuthField } from '@/components/AuthField';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';

export default function SignInScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { signIn, signInWithGoogle } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSignIn() {
    setError(null);
    setLoading(true);
    try {
      await signIn(email, password);
      router.replace('/(tabs)/');
    } catch (e: any) {
      setError(e.message ?? 'Sign-in failed. Check your email and password.');
    } finally {
      setLoading(false);
    }
  }

  async function handleGoogle() {
    setError(null);
    setLoading(true);
    try {
      const ok = await signInWithGoogle();
      if (ok) router.replace('/(tabs)/');
    } catch (e: any) {
      setError(e.message ?? 'Google sign-in failed.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>Sign in</Text>
          <Text style={styles.sub}>Access your watchlist and advisor requests.</Text>

          {error && <Text style={styles.error}>{error}</Text>}

          <AuthField
            label="Email"
            placeholder="Enter your email"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />
          <AuthField
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secure
          />

          <Pressable style={styles.forgotBtn} onPress={() => router.push('/auth/forgot-password')}>
            <Text style={styles.forgotText}>Forgot password?</Text>
          </Pressable>

          <TouchableOpacity
            style={[styles.primaryBtn, loading && styles.disabled]}
            onPress={handleSignIn}
            disabled={loading}
            activeOpacity={0.85}
          >
            {loading ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryText}>Sign in</Text>}
          </TouchableOpacity>

          <View style={styles.or}>
            <View style={styles.orLine} />
            <Text style={styles.orText}>Or</Text>
            <View style={styles.orLine} />
          </View>

          <TouchableOpacity style={[styles.socialBtn, loading && styles.disabled]} onPress={handleGoogle} disabled={loading} activeOpacity={0.85}>
            <Ionicons name="logo-google" size={18} color={colors.textPrimary} />
            <Text style={styles.socialText}>Google</Text>
          </TouchableOpacity>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Don&apos;t have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/auth/sign-up')}>
              <Text style={styles.footerLink}>Sign up</Text>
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
  inner: { flexGrow: 1, padding: 24, paddingTop: 56, paddingBottom: 32 },
  title: { fontFamily: fonts.serif, fontSize: 32, color: colors.textPrimary, textAlign: 'center' },
  sub: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginTop: 8, marginBottom: 32 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 12, marginBottom: 16, fontSize: 13 },
  forgotBtn: { alignSelf: 'flex-end', marginTop: -4, marginBottom: 24 },
  forgotText: { color: colors.primary, fontSize: 13, fontFamily: fonts.sansMedium },
  primaryBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryText: { color: colors.onPrimary, fontSize: 16, fontFamily: fonts.sansSemi },
  disabled: { opacity: 0.6 },
  or: { flexDirection: 'row', alignItems: 'center', gap: 12, marginVertical: 24 },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.textDisabled },
  orText: { fontSize: 13, color: colors.textSecondary },
  socialBtn: {
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.surface,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    shadowColor: colors.shadow,
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  socialText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 'auto', paddingTop: 32 },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { color: colors.primary, fontSize: 14, fontFamily: fonts.sansSemi },
});
