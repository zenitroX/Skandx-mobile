// Saved tab: the properties the user has saved. The profile's Saved tile opens it.
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SavedList } from '@/components/PropertyLists';
import { StatusBarScrim } from '@/components/StatusBarScrim';
import { HEADER, TabHeader } from '@/components/TabHeader';
import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export default function SavedScreen() {
  const insets = useSafeAreaInsets();
  const styles = useLegacyStyles(makeStyles);

  return (
    <View style={styles.screen}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + HEADER.top, paddingBottom: insets.bottom + 110 }]}
      >
        <TabHeader title="Saved properties" style={styles.header} />
        <SavedList />
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { paddingHorizontal: HEADER.side },
  header: { marginBottom: HEADER.gap },
});
