import { StyleSheet, Text, View } from 'react-native';

import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

/**
 * Shown when a listing has no real photos. Clearly labelled so buyers never
 * mistake it for an image of the actual property.
 */
export function PlaceholderImage({ size = 'card' }: { size?: 'card' | 'full' }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={[styles.container, size === 'full' && styles.full]}>
      <Text style={styles.icon}>🏛</Text>
      <Text style={styles.label}>No photos available</Text>
      <Text style={styles.sub}>Images will appear when the bank releases them.</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    height: 160,
    borderRadius: 8,
  },
  full: { height: 220 },
  icon: { fontSize: 32, marginBottom: 8 },
  label: { fontSize: 13, fontWeight: '600', color: colors.textSecondary },
  sub: { fontSize: 11, color: colors.textDisabled, textAlign: 'center', marginTop: 4, paddingHorizontal: 24 },
});
