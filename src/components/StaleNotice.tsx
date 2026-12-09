import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/colors';
import type { DataSource } from '@/lib/types';

/** Shown when the backend returned data from a fallback source. */
export function StaleNotice({ source }: { source: DataSource | null | undefined }) {
  if (!source) return null;
  const fresh = ['SUPABASE_LIVE', 'MEMORY_CACHE'];
  if (fresh.includes(source)) return null;
  return (
    <View style={styles.container}>
      <Text style={styles.text}>⚠ Showing cached data – listing information may be up to a few minutes old.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 16,
    paddingVertical: 8,
    marginHorizontal: 12,
    marginBottom: 4,
    borderRadius: 8,
  },
  text: { fontSize: 12, color: '#92400E', textAlign: 'center' },
});
