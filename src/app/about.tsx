import { ScrollView, View, Text, StyleSheet, Linking, Pressable, Platform } from 'react-native';
import { Stack } from 'expo-router';
import Constants from 'expo-constants';
import { useSiteSettings, useStats } from '@/hooks/queries';
import { useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { config } from '@/lib/config';
import { INDEPENDENCE_NOTICE } from '@/lib/disclaimer';
import { formatINRCompact, formatIndianNumber } from '@/lib/format';
import { fonts } from '@/lib/typography';

// No made-up fallback: show a dash if the version cannot be read.
const APP_VERSION = Constants.expoConfig?.version ?? '—';

function Row({ label, value, url }: { label: string; value: string; url?: string }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel}>{label}</Text>
      {url ? (
        <Pressable onPress={() => Linking.openURL(url)}>
          <Text style={[styles.rowValue, styles.link]}>{value}</Text>
        </Pressable>
      ) : (
        <Text style={styles.rowValue}>{value}</Text>
      )}
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const count = (n: number | null | undefined) => (n == null ? '—' : formatIndianNumber(n));

/** The platform numbers, one card per row: assets listed, auctions tracked, value, buyers. */
function StatCards() {
  const styles = useLegacyStyles(makeStyles);
  const { data } = useStats();
  const s = data?.data;
  const tiles = [
    { label: 'Assets listed', value: count(s?.assets_listed) },
    { label: 'Auctions tracked', value: count(s?.auctions_tracked) },
    { label: 'Auctioned asset value', value: s?.auctioned_asset_value == null ? '—' : formatINRCompact(s.auctioned_asset_value) },
    { label: 'Registered buyers', value: count(s?.registered_buyers) },
  ];

  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>Skandaxis in numbers</Text>
      <View style={styles.statStack}>
        {tiles.map((tile) => (
          <View key={tile.label} style={styles.statCard}>
            <Text style={styles.statLabel}>{tile.label}</Text>
            <Text style={styles.statValue}>{tile.value}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}

export default function AboutScreen() {
  const styles = useLegacyStyles(makeStyles);
  // The support address the website shows, editable there without an app update.
  const { support_email: email } = useSiteSettings().contact;
  return (
    <>
      <Stack.Screen options={{ title: 'About Skandaxis' }} />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {/* Logo / hero */}
        <View style={styles.hero}>
          <Text style={styles.logoText}>Skandaxis</Text>
          <Text style={styles.tagline}>India&apos;s bank auction property marketplace</Text>
          <Text style={styles.version}>Version {APP_VERSION}</Text>
        </View>

        <StatCards />

        <Section title="What is Skandaxis?">
          <Text style={styles.body}>
            Skandaxis helps buyers find and evaluate bank auction properties, from residential flats and
            independent houses to commercial spaces, plots and industrial assets.{'\n\n'}
            Listings are taken from public bank auction notices and set out so you can compare
            properties side by side and reach out to an advisor.{'\n\n'}
            Skandaxis does not conduct auctions or accept bids; bids go through the bank&apos;s official
            portals.
          </Text>
        </Section>

        <Section title="App info">
          <Row label="Version" value={APP_VERSION} />
          <Row label="Platform" value={Platform.OS === 'ios' ? 'iOS' : 'Android'} />
          <Row label="Website" value={config.webUrl.replace(/^https?:\/\//, '')} url={config.webUrl} />
        </Section>

        <Section title="Contact & support">
          <Row label="Email" value={email} url={`mailto:${email}`} />
        </Section>

        <Section title="Legal">
          <Row label="Privacy Policy" value="View →" url={`${config.webUrl}/privacy`} />
          <Text style={[styles.body, { marginTop: 12 }]}>
            {INDEPENDENCE_NOTICE}{'\n\n'}
            Property listings are sourced from public bank notices. Skandaxis does not guarantee
            auction outcomes. Buyers are advised to conduct independent due diligence before
            bidding.
          </Text>
        </Section>

        <Section title="Company details">
          <Text style={styles.body}>
            Our registered company name and address will be added here once registration is complete.
          </Text>
        </Section>

        <Text style={styles.copyright}>© {new Date().getFullYear()} Skandaxis. All rights reserved.</Text>
      </ScrollView>
    </>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { paddingBottom: 40 },
  hero: {
    alignItems: 'center',
    paddingVertical: 36,
    paddingHorizontal: 24,
    backgroundColor: colors.primary,
  },
  logoText: { fontSize: 32, fontWeight: '800', color: colors.onPrimary, letterSpacing: 1 },
  tagline: { fontSize: 14, color: 'rgba(255,255,255,0.85)', marginTop: 6, textAlign: 'center' },
  version: { fontSize: 12, color: 'rgba(255,255,255,0.6)', marginTop: 8 },
  section: { marginTop: 24, paddingHorizontal: 16 },
  sectionTitle: { fontSize: 12, fontWeight: '600', color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 8 },
  card: { backgroundColor: colors.surface, borderRadius: 12, padding: 16, gap: 2 },
  statStack: { gap: 12 },
  statCard: {
    backgroundColor: colors.surface,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 16,
    gap: 4,
  },
  statLabel: { fontSize: 11, fontFamily: fonts.sansSemi, letterSpacing: 0.9, color: colors.textSecondary, textTransform: 'uppercase' },
  statValue: { fontFamily: fonts.serif, fontSize: 30, color: colors.textPrimary, fontVariant: ['tabular-nums'] },
  body: { fontSize: 14, color: colors.textPrimary, lineHeight: 22 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  rowLabel: { fontSize: 14, color: colors.textPrimary },
  rowValue: { fontSize: 14, color: colors.textSecondary },
  link: { color: colors.primary },
  copyright: { textAlign: 'center', fontSize: 12, color: colors.textTertiary, marginTop: 32, marginBottom: 8 },
});
