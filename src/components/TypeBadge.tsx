import { StyleSheet, Text, View } from 'react-native';

import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import type { TypeBucket } from '@/lib/types';
import { fonts } from '@/lib/typography';

const TYPE_LABEL: Record<TypeBucket, string> = {
  residential: 'Residential',
  commercial: 'Commercial',
  land: 'Land / Plot',
  industrial: 'Industrial',
};

/** Neutral, small-caps asset type tag, as on the website's listing cards. */
export function TypeBadge({ bucket }: { bucket: TypeBucket }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.badge}>
      <Text style={styles.typeText}>{TYPE_LABEL[bucket].toUpperCase()}</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  badge: {
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
    backgroundColor: colors.neutralSoft,
  },
  typeText: { fontSize: 10, fontFamily: fonts.sansSemi, letterSpacing: 0.8, color: colors.neutralText },
});
