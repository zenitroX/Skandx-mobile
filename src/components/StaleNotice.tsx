import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/colors';

import { isStaleSource, type DataSource } from '@/lib/types';

/** Shown when the backend returned data from a fallback source. */
export function StaleNotice({ source }: { source: DataSource | null | undefined }) {
  if (!isStaleSource(source)) return null;
  return (
    <View style={styles.container}>
      <Text style={styles.text}>⚠ Showing cached data – listing information may be up to a few minutes old.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.warningSoft,
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 12,
    marginBottom: 4,
    borderRadius: 8,
  },
  text: { fontSize: 12, color: colors.warningText, textAlign: 'center' },
});
