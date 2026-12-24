// The existing full-screen filter modal (districts, budget presets, type, bank). Used by Search
// while the new bottom FilterSheet is behind its flag. Moved here unchanged from the old
// Listings tab, except that its colours now follow the theme.
import { Ionicons } from './Ionicons';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { BUDGETS, DISTRICTS_COLLAPSED, filtersFromRoute, TYPE_OPTIONS, type Filters } from '@/lib/searchFilters';
import { fonts } from '@/lib/typography';

export interface FilterModalProps {
  visible: boolean;
  onClose(): void;
  districts: string[];
  banks: string[];
  applied: Filters;
  onApply(next: Filters): void;
}

export function FilterModal({ visible, onClose, districts, banks, applied, onApply }: FilterModalProps) {
  // Mounted only while open, so the draft starts from the applied filters each time.
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      {visible && (
        <FilterBody districts={districts} banks={banks} applied={applied} onClose={onClose} onApply={onApply} />
      )}
    </Modal>
  );
}

function FilterBody({ districts, banks, applied, onClose, onApply }: {
  districts: string[];
  banks: string[];
  applied: Filters;
  onClose(): void;
  onApply(next: Filters): void;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const [draft, setDraft] = useState<Filters>(applied);
  const [showAllDistricts, setShowAllDistricts] = useState(false);

  const toggleIn = <T extends string>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((x) => x !== value) : [...list, value];

  const visibleDistricts = showAllDistricts ? districts : districts.slice(0, DISTRICTS_COLLAPSED);
  const hiddenCount = districts.length - DISTRICTS_COLLAPSED;
  const allDistricts = draft.districts.length === 0;

  return (
    <SafeAreaView style={styles.sheet} edges={['top', 'bottom']}>
      <View style={styles.sheetHeader}>
        <Pressable onPress={onClose} hitSlop={10} accessibilityLabel="Close filters">
          <Ionicons name="close" size={22} color={colors.textPrimary} />
        </Pressable>
        <Text style={styles.sheetTitle}>Filters</Text>
        <Pressable onPress={() => setDraft(filtersFromRoute())} hitSlop={10} style={styles.resetRow}>
          <Ionicons name="refresh-outline" size={15} color={colors.textSecondary} />
          <Text style={styles.resetText}>Reset</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.sheetBody}>
        <Text style={styles.section}>CITY / DISTRICT</Text>
        <View style={styles.grid}>
          <Checkbox label="All districts" checked={allDistricts} onPress={() => setDraft({ ...draft, districts: [] })} />
          {visibleDistricts.map((d) => (
            <Checkbox
              key={d}
              label={d}
              checked={draft.districts.includes(d)}
              onPress={() => setDraft({ ...draft, districts: toggleIn(draft.districts, d) })}
            />
          ))}
        </View>
        {hiddenCount > 0 && (
          <Pressable onPress={() => setShowAllDistricts((v) => !v)} style={styles.showMore} hitSlop={8}>
            <Text style={styles.showMoreText}>{showAllDistricts ? 'Show less' : `Show more (+${hiddenCount})`}</Text>
          </Pressable>
        )}

        <Text style={[styles.section, styles.sectionGap]}>RESERVE BUDGET</Text>
        <View style={styles.budgetHeader}>
          <Text style={styles.budgetLabel}>Budget</Text>
          <Text style={styles.budgetValue}>{BUDGETS[draft.budget].label}</Text>
        </View>
        <View style={styles.budgetGrid}>
          {BUDGETS.map((b, i) => {
            const on = draft.budget === i;
            return (
              <Pressable key={b.label} style={[styles.budgetChip, on && styles.budgetChipOn]} onPress={() => setDraft({ ...draft, budget: i })}>
                <Text style={[styles.budgetChipText, on && styles.budgetChipTextOn]}>{b.label}</Text>
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.section, styles.sectionGap]}>PROPERTY TYPE</Text>
        <View style={styles.grid}>
          {TYPE_OPTIONS.map((t) => (
            <Checkbox
              key={t.bucket}
              label={t.label}
              checked={draft.types.includes(t.bucket)}
              onPress={() => setDraft({ ...draft, types: toggleIn(draft.types, t.bucket) })}
            />
          ))}
        </View>

        <Text style={[styles.section, styles.sectionGap]}>AUTHORIZING BANK</Text>
        <View style={styles.list}>
          {banks.map((b) => (
            <Checkbox
              key={b}
              label={b}
              checked={draft.banks.includes(b)}
              onPress={() => setDraft({ ...draft, banks: toggleIn(draft.banks, b) })}
              wide
            />
          ))}
        </View>
      </ScrollView>

      <View style={styles.sheetFooter}>
        <TouchableOpacity style={styles.applyBtn} onPress={() => onApply(draft)} activeOpacity={0.85}>
          <Text style={styles.applyText}>Show results</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function Checkbox({ label, checked, onPress, wide = false }: {
  label: string;
  checked: boolean;
  onPress(): void;
  wide?: boolean;
}) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <Pressable
      onPress={onPress}
      style={[styles.check, wide ? styles.checkWide : styles.checkHalf]}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
    >
      <View style={[styles.box, checked && styles.boxOn]}>
        {checked && <Ionicons name="checkmark" size={13} color={colors.onPrimary} keepColor />}
      </View>
      <Text style={styles.checkLabel}>{label}</Text>
    </Pressable>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  sheet: { flex: 1, backgroundColor: colors.background },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 14 },
  sheetTitle: { fontFamily: fonts.serif, fontSize: 22, color: colors.textPrimary },
  resetRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  resetText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  sheetBody: { paddingHorizontal: 20, paddingBottom: 16 },
  section: { fontSize: 12, fontFamily: fonts.sansSemi, color: colors.textSecondary, letterSpacing: 0.5, marginBottom: 10 },
  sectionGap: { marginTop: 22 },

  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  list: { gap: 2 },
  check: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 8 },
  checkHalf: { width: '50%', paddingRight: 8 },
  checkWide: { width: '100%' },
  checkLabel: { flexShrink: 1, fontSize: 14, color: colors.textPrimary, fontFamily: fonts.sans },
  box: {
    width: 18,
    height: 18,
    borderRadius: 4,
    backgroundColor: colors.surfaceHover,
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxOn: { backgroundColor: colors.primary },
  showMore: { marginTop: 2 },
  showMoreText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.primary },

  budgetHeader: { flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginBottom: 10 },
  budgetLabel: { fontSize: 14, color: colors.textSecondary },
  budgetValue: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  budgetGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  budgetChip: {
    width: '48%',
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  budgetChipOn: { backgroundColor: colors.primaryLight },
  budgetChipText: { fontSize: 13, color: colors.textSecondary },
  budgetChipTextOn: { color: colors.primary, fontFamily: fonts.sansSemi },

  sheetFooter: { paddingHorizontal: 20, paddingVertical: 14 },
  applyBtn: { height: 52, borderRadius: 26, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  applyText: { color: colors.onPrimary, fontSize: 15, fontFamily: fonts.sansSemi },
});
