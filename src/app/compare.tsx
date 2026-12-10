// Compare up to MAX_COMPARE properties side by side.
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { formatDate, formatINR } from '@/lib/format';
import { useAuctionsByIds } from '@/hooks/queries';
import { useCompare } from '@/providers/CompareProvider';

const ROWS: { label: string; get: (l: any) => string }[] = [
  { label: 'District', get: (l) => l.district ?? '—' },
  { label: 'Type', get: (l) => l.typeBucket },
  { label: 'Reserve price', get: (l) => formatINR(l.reservePrice) },
  { label: 'EMD', get: (l) => formatINR(l.emdAmount) },
  { label: 'Auction date', get: (l) => formatDate(l.auctionDate) },
  { label: 'EMD deadline', get: (l) => formatDate(l.emdLastDate) },
  { label: 'Bank', get: (l) => l.bankName ?? '—' },
  { label: 'Possession', get: (l) => l.possessionType ? (l.possessionType === 'PHYSICAL' ? 'Physical' : l.possessionType === 'SYMBOLIC' ? 'Symbolic' : '—') : '—' },
  { label: 'Survey numbers', get: (l) => l.surveyNumbers.join(', ') || '—' },
];

export default function CompareScreen() {
  const styles = useLegacyStyles(makeStyles);
  const { ids, remove, clear } = useCompare();
  const { data: listings } = useAuctionsByIds(ids);

  if (ids.length === 0) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>No properties selected</Text>
          <Text style={styles.emptyText}>Tap &quot;Add to compare&quot; on a property to start comparing.</Text>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>Browse listings</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  const cols = listings ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView horizontal>
        <ScrollView>
          {/* Header row */}
          <View style={styles.headerRow}>
            <View style={styles.labelCol} />
            {cols.map((l) => (
              <View key={l.id} style={styles.valueCol}>
                <Text style={styles.colTitle} numberOfLines={2}>{l.title}</Text>
                <TouchableOpacity onPress={() => remove(l.id)}>
                  <Text style={styles.removeText}>✕ Remove</Text>
                </TouchableOpacity>
              </View>
            ))}
          </View>

          {/* Data rows */}
          {ROWS.map((row) => (
            <View key={row.label} style={styles.dataRow}>
              <View style={styles.labelCol}>
                <Text style={styles.rowLabel}>{row.label}</Text>
              </View>
              {cols.map((l) => (
                <View key={l.id} style={styles.valueCol}>
                  <Text style={styles.rowValue}>{row.get(l)}</Text>
                </View>
              ))}
              {/* Fill empty columns */}
              {Array.from({ length: 3 - cols.length }).map((_, i) => (
                <View key={`empty-${i}`} style={styles.valueCol} />
              ))}
            </View>
          ))}

          <TouchableOpacity style={styles.clearBtn} onPress={clear}>
            <Text style={styles.clearBtnText}>Clear compare list</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const COL_WIDTH = 160;
const LABEL_WIDTH = 110;

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: colors.textPrimary, marginBottom: 8 },
  emptyText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center' },
  backBtn: { marginTop: 20, backgroundColor: colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12 },
  backBtnText: { color: colors.onPrimary, fontWeight: '700' },
  headerRow: { flexDirection: 'row', borderBottomWidth: 1, borderColor: colors.border, backgroundColor: colors.surface },
  dataRow: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  labelCol: { width: LABEL_WIDTH, padding: 10 },
  valueCol: { width: COL_WIDTH, padding: 10 },
  colTitle: { fontSize: 12, fontWeight: '700', color: colors.textPrimary, marginBottom: 4 },
  removeText: { fontSize: 11, color: colors.error },
  rowLabel: { fontSize: 12, color: colors.textSecondary },
  rowValue: { fontSize: 12, color: colors.textPrimary },
  clearBtn: { margin: 16, alignItems: 'center' },
  clearBtnText: { color: colors.error, fontSize: 14 },
});
