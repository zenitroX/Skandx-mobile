import { StyleSheet } from 'react-native';

import { isStaleSource, type DataSource } from '@/lib/types';
import { ThemedText, ThemedView } from '@/theme';

/** Shown when the backend returned data from a fallback source. */
export function StaleNotice({ source }: { source: DataSource | null | undefined }) {
  if (!isStaleSource(source)) return null;
  return (
    <ThemedView bg="warningSoft" style={styles.container}>
      <ThemedText tone="warningText" style={styles.text}>
        ⚠ Showing cached data – listing information may be up to a few minutes old.
      </ThemedText>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 16,
    marginBottom: 8,
    borderRadius: 10,
  },
  text: { fontSize: 12, textAlign: 'center' },
});
