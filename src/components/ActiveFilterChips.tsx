// Removable chips for the active search filters, shown above the results. A chip clears just its
// own filter; "Clear all" resets the set, including filters that came from a Home or Explore shortcut.
import { Ionicons } from '@expo/vector-icons';
import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { activeFilterChips, filtersFromRoute, type Filters } from '@/lib/searchFilters';
import { fonts } from '@/lib/typography';
import { ThemedText, useTheme } from '@/theme';

export interface ActiveFilterChipsProps {
  filters: Filters;
  onChange(next: Filters): void;
}

export function ActiveFilterChips({ filters, onChange }: ActiveFilterChipsProps) {
  const { colors } = useTheme();
  const chips = activeFilterChips(filters);
  if (chips.length === 0) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      style={styles.scroll}
      contentContainerStyle={styles.row}
    >
      {chips.map((chip) => (
        <Pressable
          key={chip.key}
          onPress={() => onChange(chip.remove)}
          accessibilityRole="button"
          accessibilityLabel={`Remove ${chip.label} filter`}
          style={({ pressed }) => [styles.chip, { backgroundColor: colors.accentSoft }, pressed && styles.pressed]}
        >
          <ThemedText tone="accent" style={styles.label} numberOfLines={1}>
            {chip.label}
          </ThemedText>
          <Ionicons name="close" size={14} color={colors.accent} />
        </Pressable>
      ))}
      {chips.length > 1 ? (
        <Pressable onPress={() => onChange(filtersFromRoute())} accessibilityRole="button" style={styles.clear}>
          <ThemedText tone="textMuted" style={styles.label}>
            Clear all
          </ThemedText>
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 0 },
  row: { paddingHorizontal: 16, paddingBottom: 8, gap: 8, alignItems: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, height: 32, paddingHorizontal: 12, borderRadius: 16 },
  clear: { height: 32, justifyContent: 'center', paddingHorizontal: 8 },
  label: { fontSize: 13, fontFamily: fonts.sansMedium, maxWidth: 180 },
  pressed: { opacity: 0.7 },
});
