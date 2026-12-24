// Advisor requests: what the user has asked the desk and where each one stands. Opened from Profile.
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { EnquiryList } from '@/components/PropertyLists';
import { useMyLeads } from '@/hooks/queries';
import { useAuth } from '@/providers/AuthProvider';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export default function RequestsScreen() {
  const insets = useSafeAreaInsets();
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { user } = useAuth();
  const { refetch } = useMyLeads();
  const [refreshing, setRefreshing] = useState(false);

  // The advisory desk changes a request's status on its side, so the list can be pulled to refresh.
  const onRefresh = () => {
    setRefreshing(true);
    void refetch().finally(() => setRefreshing(false));
  };

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      refreshControl={user ? (
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} colors={[colors.primary]} />
      ) : undefined}
    >
      <View style={styles.card}>
        <EnquiryList />
      </View>
    </ScrollView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, paddingHorizontal: 14, paddingVertical: 4 },
});
