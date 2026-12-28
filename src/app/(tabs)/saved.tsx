// Saved tab: the properties the user has saved. The profile's Saved tile opens it.
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SavedList } from '@/components/PropertyLists';
import { AdvisorButton, HEADER, PinnedTabHeader } from '@/components/TabHeader';
import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const styles = useLegacyStyles(makeStyles);

  return (
    <View style={styles.screen}>
      <PinnedTabHeader title="Saved properties" action={<AdvisorButton />} />
      <ScrollView contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 110 }]}>
        <SavedList />
      </ScrollView>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: HEADER.side, paddingTop: HEADER.gap - 8 },
});
