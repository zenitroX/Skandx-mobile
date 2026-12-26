import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { useAuth } from '@/providers/AuthProvider';

export default function ForgotPasswordScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { resetPassword } = useAuth();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handle() {
    setError(null); setLoading(true);
    try { await resetPassword(email); setSent(true); } catch (e: any) { setError(e.message ?? 'Failed.'); }
    finally { setLoading(false); }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.inner}>
        <Text style={styles.title}>Reset your password</Text>
        {sent ? (
          <>
            <Text style={styles.sent}>Reset link sent to {email}. Open the email on this phone: the link opens Skandaxis, where you can set a new password.</Text>
            <TouchableOpacity onPress={() => router.replace('/auth/sign-in')} style={styles.btn}><Text style={styles.btnText}>Back to sign in</Text></TouchableOpacity>
          </>
        ) : (
          <>
            {error && <Text style={styles.error}>{error}</Text>}
            <TextInput style={styles.input} placeholder="Your email" placeholderTextColor={colors.textDisabled} value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
            <TouchableOpacity style={[styles.btn, loading && { opacity: 0.6 }]} onPress={handle} disabled={loading}>
              {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Send reset link</Text>}
            </TouchableOpacity>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  inner: { padding: 24 },
  title: { fontSize: 22, fontWeight: '800', color: colors.textPrimary, marginBottom: 20 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  input: { backgroundColor: colors.surfaceHover, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 14, fontSize: 15, color: colors.textPrimary, marginBottom: 16, borderWidth: 1, borderColor: colors.border },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  btnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  sent: { color: colors.textSecondary, fontSize: 14, lineHeight: 22, marginBottom: 24 },
});
