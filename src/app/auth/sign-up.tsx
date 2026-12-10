import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '@/lib/colors';
import { parsePhone } from '@/lib/phone';
import { useAuth } from '@/providers/AuthProvider';

export default function SignUpScreen() {
  const { signUp } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSignUp() {
    setError(null);
    if (!name.trim()) { setError('Enter your full name.'); return; }
    if (phone.trim()) {
      const parsed = parsePhone(phone);
      if (!parsed.valid) { setError(parsed.error ?? 'Invalid phone number.'); return; }
    }
    setLoading(true);
    try {
      const hasSession = await signUp({ email: email.trim(), password, fullName: name.trim(), phone: phone.trim() || undefined });
      if (hasSession) {
        router.replace('/(tabs)/');
      } else {
        setSuccess(true);
      }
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
          <Text style={styles.successIcon}>✉️</Text>
          <Text style={styles.successTitle}>Check your email</Text>
          <Text style={styles.successText}>We sent a confirmation link to {email}. Click it to activate your account.</Text>
          <TouchableOpacity onPress={() => router.replace('/auth/sign-in')} style={styles.btn}>
            <Text style={styles.btnText}>Sign in</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.inner}>
          <Text style={styles.title}>Create your account</Text>
          {error && <Text style={styles.error}>{error}</Text>}
          <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textDisabled} value={name} onChangeText={setName} autoCapitalize="words" />
          <TextInput style={styles.input} placeholder="Email" placeholderTextColor={colors.textDisabled} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
          <TextInput style={styles.input} placeholder="Phone (optional)" placeholderTextColor={colors.textDisabled} value={phone} onChangeText={setPhone} keyboardType="phone-pad" />
          <TextInput style={styles.input} placeholder="Password (min 6 chars)" placeholderTextColor={colors.textDisabled} value={password} onChangeText={setPassword} secureTextEntry />
          <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={handleSignUp} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Create account</Text>}
          </TouchableOpacity>
          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.replace('/auth/sign-in')}><Text style={styles.footerLink}>Sign in</Text></TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 24, paddingTop: 48 },
  title: { fontSize: 26, fontWeight: '800', color: colors.textPrimary, marginBottom: 24 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  input: { backgroundColor: colors.surfaceHover, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: colors.textPrimary, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  btnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  footer: { flexDirection: 'row', justifyContent: 'center', marginTop: 24 },
  footerText: { color: colors.textSecondary, fontSize: 14 },
  footerLink: { color: colors.primary, fontSize: 14, fontWeight: '600' },
  successBox: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  successIcon: { fontSize: 48, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 10 },
  successText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 32 },
});
