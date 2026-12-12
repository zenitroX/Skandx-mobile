import { StyleSheet, Text, View } from 'react-native';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { auctionStatus, type AuctionTone } from '@/lib/display';
import { fonts } from '@/lib/typography';

const tones = (colors: LegacyColors): Record<AuctionTone, { bg: string; fg: string }> => ({
  closed: { bg: colors.neutralSoft, fg: colors.neutralText },
  today: { bg: colors.errorSoft, fg: colors.errorText },
  soon: { bg: colors.warningSoft, fg: colors.warningText },
  later: { bg: colors.primaryLight, fg: colors.primary },
});

/**
 * "In 6 days" / "Today" / "Auction closed" pill, coloured like the website's watchlist.
 * `glass` is for sitting on top of a photo: a frosted white fill instead of the tone colour.
 */
export function AuctionPill({ date, glass = false }: { date: string | null | undefined; glass?: boolean }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const status = auctionStatus(date);
  if (!status) return null;
  const tone = tones(colors)[status.tone];
  return (
    <View style={[styles.pill, { backgroundColor: glass ? colors.glassSolid : tone.bg }]}>
      <Text style={[styles.text, { color: tone.fg }]}>{status.text}</Text>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  pill: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 999 },
  text: { fontSize: 12, fontFamily: fonts.sansSemi },
});
