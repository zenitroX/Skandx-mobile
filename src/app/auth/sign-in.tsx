import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, StyleSheet, Text,
  TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/lib/colors';
import { useAuth } from '@/providers/AuthProvider';

export default function SignInScreen() {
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
      <KeyboardAvoidingView style={styles.inner} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <Text style={styles.title}>Sign in to SKANDX</Text>
        <Text style={styles.sub}>Access your watchlist and advisor requests.</Text>

        {error && <Text style={styles.error}>{error}</Text>}

        <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textDisabled}
          value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" />
        <TextInput style={styles.input} placeholder="Password" placeholderTextColor={colors.textDisabled}
          value={password} onChangeText={setPassword} secureTextEntry />

        <TouchableOpacity
          style={styles.forgotBtn}
          onPress={() => router.push('/auth/forgot-password')}
        >
          <Text style={styles.forgotText}>Forgot password?</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.btn, loading && styles.btnDisabled]} onPress={handleSignIn} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Sign in</Text>}
        </TouchableOpacity>

        <View style={styles.divider}><View style={styles.divLine} /><Text style={styles.divText}>or</Text><View style={styles.divLine} /></View>

        <TouchableOpacity style={styles.googleBtn} onPress={handleGoogle} disabled={loading}>
          <Text style={styles.googleBtnText}>Continue with Google</Text>
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Don&apos;t have an account? </Text>
          <TouchableOpacity onPress={() => router.replace('/auth/sign-up')}>
            <Text style={styles.footerLink}>Create one</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  inner: { flex: 1, padding: 24, justifyContent: 'center' },
  title: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, marginBottom: 6 },
  sub: { fontSize: 14, color: colors.textSecondary, marginBottom: 28 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  input: { backgroundColor: colors.surfaceHover, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: colors.textPrimary, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  forgotBtn: { alignSelf: 'flex-end', marginBottom: 20 },
  forgotText: { color: colors.primary, fontSize: 13 },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginBottom: 16 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  divider: { flexDirection: 'row', alignItems: 'center', marginBottom: 16, gap: 8 },
  divLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  divText: { fontSize: 12, color: colors.textSecondary },
  googleBtn: { borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginBottom: 24 },
  googleBtnText: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  footer: { flexDirection: 'row', justifyContent: 'center' },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { color: colors.primary, fontSize: 14, fontWeight: '600' },
});
