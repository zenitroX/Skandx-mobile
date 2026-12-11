import { StyleSheet, Text, View } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { titleCase } from '@/lib/format';
import type { TypeBucket } from '@/lib/types';

export function TypeBadge({ bucket }: { bucket: TypeBucket }) {
  const styles = useLegacyStyles(makeStyles);
  const colors = useLegacyColors();
  return (
    <View style={[styles.badge, { backgroundColor: colors[bucket] }]}>
      <Text style={styles.text}>{titleCase(bucket)}</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  badge: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: { color: colors.onPrimary, fontSize: 11, fontWeight: '600' },
});
