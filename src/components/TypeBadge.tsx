import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/colors';
import { titleCase } from '@/lib/format';
import type { TypeBucket } from '@/lib/types';

const BUCKET_COLOR: Record<TypeBucket, string> = {
  residential: colors.residential,
  commercial: colors.commercial,
  land: colors.land,
  industrial: colors.industrial,
};

export function TypeBadge({ bucket }: { bucket: TypeBucket }) {
  return (
    <View style={[styles.badge, { backgroundColor: BUCKET_COLOR[bucket] }]}>
      <Text style={styles.text}>{titleCase(bucket)}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  text: { color: colors.onPrimary, fontSize: 11, fontWeight: '600' },
});
