import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { buyerProfile } from '@/lib/display';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';
import { useLegacyColors } from '@/theme/legacy';

/**
 * The signed-in person's picture in a circle, or their initial if there is none (or it fails to
 * load). Signed out, `fallback` is drawn instead.
 */
export function ProfileAvatar({ size, ring, fallback }: { size: number; ring?: string; fallback: ReactNode }) {
  const colors = useLegacyColors();
  const { user, profile } = useAuth();
  if (!user) return fallback;
  const { name, avatarUrl } = buyerProfile(profile);
  const initial = (name?.[0] ?? user.email?.[0] ?? '?').toUpperCase();

  return (
    <View
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: colors.primary },
        ring ? { borderWidth: 1.5, borderColor: ring } : null,
      ]}
    >
      <Text style={[styles.initial, { fontSize: size * 0.45, color: colors.onPrimary }]} allowFontScaling={false}>
        {initial}
      </Text>
      {!!avatarUrl && <Image source={{ uri: avatarUrl }} style={StyleSheet.absoluteFill} contentFit="cover" />}
    </View>
  );
}

const styles = StyleSheet.create({
  circle: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  initial: { fontFamily: fonts.serif },
});
