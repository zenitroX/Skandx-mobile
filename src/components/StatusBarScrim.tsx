import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

/**
 * A solid strip behind the status bar, so content scrolling up under it stays readable.
 * Render it last inside a screen whose scroll content starts below the top inset.
 */
export function StatusBarScrim() {
  const styles = useLegacyStyles(makeStyles);
  const { top } = useSafeAreaInsets();
  return <View pointerEvents="none" style={[styles.scrim, { height: top }]} />;
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  scrim: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: colors.background },
});
