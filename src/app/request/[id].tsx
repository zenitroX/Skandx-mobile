// One advisor request: where it stands, the property, its documents and a way to follow up.
// Opened from the requests list. The server keeps no advisor notes or files yet.
import { router, useLocalSearchParams } from 'expo-router';
import type { ReactNode } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Ionicons';
import { Empty, WatchRow } from '@/components/PropertyLists';
import { useAuction, useMyLeads, useSiteSettings } from '@/hooks/queries';
import { AGREEMENT_TEXT, AGREEMENT_VERSION, PAID_TYPES } from '@/lib/agreement';
import { formatDate, titleCase } from '@/lib/format';
import { telHref, whatsappHref } from '@/lib/siteSettings';
import type { InquiryType } from '@/lib/types';
import { fonts } from '@/lib/typography';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

// The four states the advisory desk can set, in the order a request moves through them.
const STEPS = [
  { status: 'REQUEST_RECEIVED', label: 'Request received', note: 'The advisory desk has your request and will contact you.' },
  { status: 'CONTACTED', label: 'Contacted', note: 'An advisor has been in touch with you.' },
  { status: 'IN_PROGRESS', label: 'In progress', note: 'Your advisor is working on it.' },
  { status: 'CLOSED', label: 'Closed', note: 'This request is closed.' },
];

export default function RequestScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: leads, isLoading, isLoadingError, refetch } = useMyLeads();
  const lead = leads?.find((l) => l.id === id);
  const property = useAuction(lead?.propertyId);
  const { contact } = useSiteSettings();

  if (!lead) {
    return (
      <View style={styles.screen}>
        {isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : isLoadingError ? (
          <Empty text="Couldn't load this request. Tap to try again." onPress={() => void refetch()} />
        ) : (
          <Empty text="This request wasn't found." />
        )}
      </View>
    );
  }

  const listing = property.data?.listing;
  const step = STEPS.findIndex((s) => s.status === lead.status);
  const tel = telHref(contact);
  const wa = whatsappHref({
    whatsapp_number: contact.whatsapp_number,
    whatsapp_message: `Hi, I'm following up on my Skandaxis request ${lead.leadCode}.`,
  });

  return (
    <ScrollView style={styles.screen} contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}>
      <View style={styles.card}>
        <Text style={styles.title}>{lead.propertyTitle ?? lead.propertyId}</Text>
        <Text style={styles.body}>{titleCase(lead.inquiryType)}  ·  {formatDate(lead.createdAt)}</Text>
        {!!lead.leadCode && <Text style={styles.body}>Reference: {lead.leadCode}</Text>}
      </View>

      <Section title="Follow-up">
        {step < 0 ? (
          <Text style={styles.label}>{titleCase(lead.status)}</Text>
        ) : (
          STEPS.map((s, i) => (
            <View key={s.status} style={styles.row}>
              <Ionicons name={i <= step ? 'checkmark-circle' : 'ellipse-outline'} size={20} />
              <View style={styles.grow}>
                <Text style={[styles.label, i > step && styles.ahead]}>{s.label}</Text>
                {i === step && <Text style={styles.body}>{s.note}</Text>}
              </View>
            </View>
          ))
        )}
        {(!!wa || !!tel) && (
          <View style={styles.buttons}>
            {!!wa && (
              <TouchableOpacity style={styles.button} onPress={() => void Linking.openURL(wa)} accessibilityRole="button">
                <Ionicons name="logo-whatsapp" size={17} color={colors.onPrimary} keepColor />
                <Text style={styles.buttonText}>WhatsApp</Text>
              </TouchableOpacity>
            )}
            {!!tel && (
              <TouchableOpacity
                style={[styles.button, styles.buttonSoft]}
                onPress={() => void Linking.openURL(tel)}
                accessibilityRole="button"
                accessibilityLabel={`Call ${contact.hotline_display || contact.hotline_tel}`}
              >
                <Ionicons name="call-outline" size={17} />
                <Text style={[styles.buttonText, styles.buttonSoftText]}>Call</Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </Section>

      <Section title="Property">
        {listing ? (
          <WatchRow listing={listing} />
        ) : property.isLoading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <Empty text="Couldn't load the property. Tap to try again." onPress={() => void property.refetch()} />
        )}
      </Section>

      <Section title="Documents">
        {listing?.noticePdfUrl ? (
          <TouchableOpacity
            style={styles.row}
            onPress={() => router.push({ pathname: '/pdf', params: { id: listing.routeKey } })}
            accessibilityRole="button"
          >
            <Ionicons name="document-text-outline" size={20} />
            <Text style={[styles.label, styles.grow]}>Bank auction notice (PDF)</Text>
            <Ionicons name="chevron-forward" size={18} />
          </TouchableOpacity>
        ) : (
          <Text style={styles.body}>
            {property.isLoading ? 'Looking for the bank notice…' : 'No bank notice is available for this property.'}
          </Text>
        )}
        {PAID_TYPES.includes(lead.inquiryType as InquiryType) && (
          <View style={styles.agreement}>
            <Text style={styles.label}>
              Service agreement you accepted ({lead.agreementVersion ?? 'version not recorded'})
            </Text>
            {lead.agreementVersion === AGREEMENT_VERSION ? (
              <Text style={styles.body}>{AGREEMENT_TEXT}</Text>
            ) : (
              <Text style={styles.body}>
                The full wording of this version is not kept in the app. Ask the advisory desk for a copy.
              </Text>
            )}
          </View>
        )}
      </Section>
    </ScrollView>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View>
      <Text style={styles.heading}>{title}</Text>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  loading: { marginVertical: 28 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 16, gap: 6 },
  heading: { fontFamily: fonts.serif, fontSize: 19, color: colors.textPrimary, marginTop: 24, marginBottom: 10, paddingHorizontal: 4 },
  title: { fontFamily: fonts.serif, fontSize: 21, lineHeight: 27, color: colors.textPrimary },
  label: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.textPrimary },
  body: { fontSize: 13, lineHeight: 19, fontFamily: fonts.sans, color: colors.textSecondary },
  ahead: { fontFamily: fonts.sans, color: colors.textSecondary },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 40 },
  grow: { flex: 1 },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  button: { flex: 1, height: 46, borderRadius: 12, backgroundColor: colors.primary, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.onPrimary },
  buttonSoft: { backgroundColor: colors.primaryLight },
  buttonSoftText: { color: colors.primary },
  agreement: { gap: 6, marginTop: 10 },
});
