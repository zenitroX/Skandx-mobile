import { Linking, StyleSheet, Text } from 'react-native';

import { config } from '@/lib/config';
import { fonts } from '@/lib/typography';
import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

/** What happens to the details typed above it, with a link to the privacy policy. */
export function PrivacyLink({ children }: { children: string }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <Text style={styles.text}>
      {children}{' '}
      <Text style={styles.link} accessibilityRole="link" onPress={() => void Linking.openURL(`${config.webUrl}/privacy`)}>
        Privacy policy
      </Text>
    </Text>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  text: { fontSize: 13, lineHeight: 19, fontFamily: fonts.sans, color: colors.textSecondary, marginTop: 12 },
  link: { fontFamily: fonts.sansSemi, color: colors.primary },
});
