// Shown for a link that matches no screen, instead of Expo Router's developer page.
import { Stack, router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { fonts } from '@/lib/typography';
import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export default function NotFoundScreen() {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.screen}>
      <Stack.Screen options={{ headerShown: false }} />
      <Text style={styles.title} accessibilityRole="header">Page not found</Text>
      <Text style={styles.body}>The link may be old or typed wrongly.</Text>
      <Pressable style={styles.btn} onPress={() => router.replace('/(tabs)/')} accessibilityRole="button">
        <Text style={styles.btnText}>Go to Home</Text>
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12, backgroundColor: colors.background },
  title: { fontFamily: fonts.serif, fontSize: 24, color: colors.textPrimary, textAlign: 'center' },
  body: { fontFamily: fonts.sans, fontSize: 15, lineHeight: 22, color: colors.textSecondary, textAlign: 'center' },
  btn: { marginTop: 12, height: 52, paddingHorizontal: 28, borderRadius: 26, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.primary },
  btnText: { fontFamily: fonts.sansSemi, fontSize: 16, color: colors.onPrimary },
});
