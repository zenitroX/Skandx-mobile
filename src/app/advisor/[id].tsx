// Advisor request form with agreement step for paid assistance types.
// 5% agreement text is marked "proposed" – needs legal sign-off before launch.
import { router, useLocalSearchParams } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, ScrollView, StyleSheet,
  Switch, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { DUPLICATE_REQUEST_MESSAGE } from '@/lib/enquiry';
import { parsePhone } from '@/lib/phone';
import type { InquiryType } from '@/lib/types';
import { useAuth } from '@/providers/AuthProvider';
import { useAuction, useCreateLead } from '@/hooks/queries';

/** Inquiry types that require the 5% service agreement (every type except GENERAL_GUIDANCE). */
const PAID_TYPES: InquiryType[] = [
  'PHYSICAL_INSPECTION',
  'DOCUMENT_REVIEW',
  'LEGAL_COORDINATION',
  'AUCTION_GUIDANCE',
  'COMPLETE_ASSISTANCE',
];

const INQUIRY_LABELS: Record<InquiryType, string> = {
  GENERAL_GUIDANCE: 'General guidance (free)',
  PHYSICAL_INSPECTION: 'Site inspection',
  DOCUMENT_REVIEW: 'Document review',
  LEGAL_COORDINATION: 'Legal coordination',
  AUCTION_GUIDANCE: 'Auction guidance',
  COMPLETE_ASSISTANCE: 'Complete assistance',
};

/** Agreement text version v1.0-proposed. Subject to legal sign-off before launch. */
const AGREEMENT_VERSION = 'v1.0-proposed';
const AGREEMENT_TEXT =
  "I agree that if I proceed with purchasing this property with SKANDX's assistance, SKANDX will be entitled to a service fee of 5% of the final hammer price at auction. This agreement is in effect once I submit this request and choose a paid assistance type.";

export default function AdvisorScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: propData, isLoading: propLoading } = useAuction(id);
  const { profile } = useAuth();
  const createLead = useCreateLead();
  // Keeps the form above the keyboard; the offset accounts for the stack header.
  const headerHeight = useHeaderHeight();

  const [inquiryType, setInquiryType] = useState<InquiryType>('GENERAL_GUIDANCE');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [message, setMessage] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [legalName, setLegalName] = useState(profile.full_name ?? '');
  const [submitted, setSubmitted] = useState(false);
  const [leadCode, setLeadCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const listing = propData?.listing;
  const isPaid = PAID_TYPES.includes(inquiryType);

  async function handleSubmit() {
    setError(null);
    const phoneRes = parsePhone(phone);
    if (!phoneRes.valid) { setError(phoneRes.error ?? 'Enter a valid phone number.'); return; }
    if (isPaid && !agreed) { setError('Please read and accept the service agreement.'); return; }
    if (isPaid && !legalName.trim()) { setError('Enter your full legal name to sign the agreement.'); return; }

    try {
      const res = await createLead.mutateAsync({
        propertyId: id!,
        propertyTitle: listing?.title,
        customerName: profile.full_name ?? undefined,
        phone: phoneRes.e164,
        preferredContact: 'PHONE',
        inquiryType,
        message: message.trim() || undefined,
        agreementAccepted: isPaid ? true : undefined,
        acceptedName: isPaid ? legalName.trim() : undefined,
      });
      setLeadCode(res.leadCode);
      setSubmitted(true);
    } catch (e: any) {
      if (e?.status === 409) {
        setError(DUPLICATE_REQUEST_MESSAGE);
      } else if (e?.status === 429) {
        setError('Too many requests. Please wait a moment and try again.');
      } else {
        setError(e?.message ?? 'Failed to submit. Please try again.');
      }
    }
  }

  if (propLoading) return <View style={styles.center}><ActivityIndicator color={colors.primary} /></View>;

  if (submitted) {
    return (
      <SafeAreaView style={styles.safe} edges={['bottom']}>
        <View style={styles.successBox}>
          <Text style={styles.successIcon}>✅</Text>
          <Text style={styles.successTitle}>Request sent!</Text>
          <Text style={styles.successRef}>Reference: {leadCode}</Text>
          <Text style={styles.successText}>An advisor will contact you within one business day. You can track the status in your Profile under &quot;Requests&quot;.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.back()}><Text style={styles.btnText}>Done</Text></TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={headerHeight}>
        <ScrollView contentContainerStyle={styles.inner}>
          {listing && (
            <View style={styles.propCard}>
              <Text style={styles.propTitle} numberOfLines={2}>{listing.title}</Text>
              <Text style={styles.propSub}>{listing.locationLine || '—'}</Text>
            </View>
          )}

          <Text style={styles.sectionLabel}>Type of assistance</Text>
          {(Object.keys(INQUIRY_LABELS) as InquiryType[]).map((type) => (
            <TouchableOpacity
              key={type}
              style={[styles.typeRow, inquiryType === type && styles.typeRowActive]}
              onPress={() => { setInquiryType(type); setAgreed(false); }}
            >
              <View style={[styles.radio, inquiryType === type && styles.radioActive]} />
              <Text style={[styles.typeLabel, inquiryType === type && styles.typeLabelActive]}>
                {INQUIRY_LABELS[type]}
              </Text>
            </TouchableOpacity>
          ))}

          <Text style={styles.sectionLabel}>Contact</Text>
          <TextInput style={styles.input} placeholder="Your phone number" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholderTextColor={colors.textDisabled} />
          <TextInput style={[styles.input, { height: 80 }]} placeholder="Message (optional)" value={message} onChangeText={setMessage} multiline placeholderTextColor={colors.textDisabled} />

          {isPaid && (
            <View style={styles.agreementBox}>
              <Text style={styles.agreementTitle}>Service agreement ({AGREEMENT_VERSION})</Text>
              {/* NOTE: This text needs legal review before launch. */}
              <Text style={styles.agreementText}>{AGREEMENT_TEXT}</Text>
              <TextInput style={styles.input} placeholder="Your full legal name" value={legalName} onChangeText={setLegalName} autoCapitalize="words" placeholderTextColor={colors.textDisabled} />
              <View style={styles.switchRow}>
                <Switch value={agreed} onValueChange={setAgreed} trackColor={{ true: colors.primary }} />
                <Text style={styles.switchLabel}>I have read and agree to the 5% service fee</Text>
              </View>
            </View>
          )}

          {error && <Text style={styles.error}>{error}</Text>}

          <TouchableOpacity
            style={[styles.btn, createLead.isPending && { opacity: 0.6 }]}
            onPress={handleSubmit}
            disabled={createLead.isPending}
          >
            {createLead.isPending ? <ActivityIndicator color="#fff" /> : <Text style={styles.btnText}>Submit request</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  inner: { padding: 16, paddingBottom: 32 },
  propCard: { backgroundColor: colors.primaryLight, borderRadius: 10, padding: 14, marginBottom: 20 },
  propTitle: { fontSize: 14, fontWeight: '700', color: colors.primary },
  propSub: { fontSize: 12, color: colors.primary, opacity: 0.8, marginTop: 4 },
  sectionLabel: { fontSize: 13, fontWeight: '600', color: colors.textSecondary, marginTop: 16, marginBottom: 8 },
  typeRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10, marginBottom: 6, backgroundColor: colors.surface, gap: 12 },
  typeRowActive: { backgroundColor: colors.primaryLight, borderWidth: 1.5, borderColor: colors.primary },
  radio: { width: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: colors.border },
  radioActive: { borderColor: colors.primary, backgroundColor: colors.primary },
  typeLabel: { fontSize: 14, color: colors.textSecondary },
  typeLabelActive: { color: colors.primary, fontWeight: '600' },
  input: { backgroundColor: colors.surfaceHover, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.textPrimary, marginBottom: 12, borderWidth: 1, borderColor: colors.border },
  agreementBox: { backgroundColor: colors.warningSoft, borderRadius: 12, padding: 16, marginVertical: 12 },
  agreementTitle: { fontSize: 13, fontWeight: '700', color: colors.warningText, marginBottom: 8 },
  agreementText: { fontSize: 12, color: colors.warningText, lineHeight: 18, marginBottom: 12 },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 8 },
  switchLabel: { fontSize: 13, color: colors.warningText, flex: 1 },
  error: { backgroundColor: colors.errorSoft, color: colors.error, padding: 12, borderRadius: 8, marginBottom: 16, fontSize: 13 },
  btn: { backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center', marginTop: 8 },
  btnText: { color: colors.onPrimary, fontSize: 16, fontWeight: '700' },
  successBox: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center' },
  successIcon: { fontSize: 48, marginBottom: 16 },
  successTitle: { fontSize: 22, fontWeight: '700', color: colors.textPrimary, marginBottom: 6 },
  successRef: { fontSize: 13, color: colors.textSecondary, marginBottom: 10 },
  successText: { fontSize: 14, color: colors.textSecondary, textAlign: 'center', marginBottom: 32, lineHeight: 22 },
});
