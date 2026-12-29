// Deep-link target for Google sign-in: com.skandaxis.app://auth/callback?code=…
// On Android the redirect reaches the router as well as the auth session, and if Android
// closed the app while the browser was open, this screen is the only thing that sees it.
// Either way it finishes sign-in and returns to the app instead of "Unmatched route".
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useCloseWhenSignedIn } from '@/hooks/useCloseWhenSignedIn';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { linkErrorMessage } from '@/lib/authCallback';
import { exchangeCodeOnce } from '@/lib/supabase';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';

export default function AuthCallbackScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const params = useLocalSearchParams<{ code?: string; sb_flow_id?: string; error?: string; error_code?: string; error_description?: string }>();
  const { user } = useAuth();
  const code = params.code;
  const flowId = params.sb_flow_id;
  const [error, setError] = useState<string | null>(
    params.error || params.error_code || params.error_description || !code
      ? linkErrorMessage(params.error_code ?? params.error, 'Google sign-in did not complete.')
      : null,
  );

  useEffect(() => {
    if (!code || user) return;
    exchangeCodeOnce(code, flowId).catch((e: unknown) => {
      setError(e instanceof Error && e.message ? e.message : 'Google sign-in failed.');
    });
  }, [code, flowId, user]);

  useCloseWhenSignedIn();

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.center}>
        {error ? (
          <>
            <Text style={styles.title}>Couldn&apos;t sign you in</Text>
            <Text style={styles.body}>{error}</Text>
            <Pressable style={styles.btn} onPress={() => router.replace('/auth/sign-in')} accessibilityRole="button">
              <Text style={styles.btnText}>Back to sign in</Text>
            </Pressable>
          </>
        ) : (
          <>
            <ActivityIndicator color={colors.primary} size="large" />
            <Text style={styles.body}>Signing you in…</Text>
          </>
        )}
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  title: { fontFamily: fonts.serif, fontSize: 24, color: colors.textPrimary, textAlign: 'center' },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  btn: { marginTop: 12, backgroundColor: colors.primary, borderRadius: 26, height: 52, paddingHorizontal: 28, alignItems: 'center', justifyContent: 'center' },
  btnText: { fontFamily: fonts.sansSemi, fontSize: 16, color: colors.onPrimary },
});
