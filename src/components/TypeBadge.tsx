import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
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
    <View style={[styles.badge, styles.neutral]}>
      <Text style={styles.typeText}>{TYPE_LABEL[bucket].toUpperCase()}</Text>
    </View>
  );
}

/** "Verified" (green, with a tick) once published after review, else "Pending review" (amber). */
export function VerifiedBadge({ verified }: { verified: boolean }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return verified ? (
    <View style={[styles.badge, styles.verified]}>
      <Ionicons name="checkmark" size={12} color={colors.successText} />
      <Text style={[styles.statusText, { color: colors.successText }]}>Verified</Text>
    </View>
  ) : (
    <View style={[styles.badge, styles.pending]}>
      <Text style={[styles.statusText, { color: colors.warningText }]}>Pending review</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  neutral: { backgroundColor: colors.neutralSoft },
  verified: { backgroundColor: colors.successSoft },
  pending: { backgroundColor: colors.warningSoft },
  typeText: { fontSize: 10, fontFamily: fonts.sansSemi, letterSpacing: 0.8, color: colors.neutralText },
  statusText: { fontSize: 11, fontFamily: fonts.sansMedium },
});
