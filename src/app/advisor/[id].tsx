// Advisor request form with agreement step for paid assistance types.
// 5% agreement text is marked "proposed" – needs legal sign-off before launch.
// Styled like the rest of the app: white cards, navy selection, serif headings.
import { Ionicons } from '@/components/Ionicons';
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
import { fonts } from '@/lib/typography';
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
  // Keeps the form above the keyboard; the offset accounts for the stack header.
  const headerHeight = useHeaderHeight();
  const { data: propData, isLoading: propLoading } = useAuction(id);
  const { profile } = useAuth();
  const createLead = useCreateLead();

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
          <View style={styles.successIcon}>
            <Ionicons name="checkmark" size={36} color={colors.success} />
          </View>
          <Text style={styles.successTitle}>Request sent!</Text>
          <Text style={styles.successRef}>Reference: {leadCode}</Text>
          <Text style={styles.successText}>An advisor will contact you on the number you gave. You can track the status in your Profile under &quot;Requests&quot;.</Text>
          <TouchableOpacity style={styles.btn} onPress={() => router.back()} activeOpacity={0.85}>
            <Text style={styles.btnText}>Done</Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding" keyboardVerticalOffset={headerHeight}>
        <ScrollView contentContainerStyle={styles.inner} keyboardShouldPersistTaps="handled">
          {listing && (
            <View style={styles.card}>
              <Text style={styles.propTitle} numberOfLines={2}>{listing.title}</Text>
              <View style={styles.propPlace}>
                <Ionicons name="location" size={15} color={colors.primary} />
                <Text style={styles.propSub} numberOfLines={2}>{listing.locationLine || '—'}</Text>
              </View>
            </View>
          )}

          <Text style={styles.sectionLabel}>Type of assistance</Text>
          {(Object.keys(INQUIRY_LABELS) as InquiryType[]).map((type) => {
            const active = inquiryType === type;
            return (
              <TouchableOpacity
                key={type}
                style={[styles.typeRow, active && styles.typeRowActive]}
                onPress={() => { setInquiryType(type); setAgreed(false); }}
                activeOpacity={0.8}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
              >
                <View style={[styles.radio, active && styles.radioActive]}>
                  {active && <View style={styles.radioDot} />}
                </View>
                <Text style={[styles.typeLabel, active && styles.typeLabelActive]}>{INQUIRY_LABELS[type]}</Text>
              </TouchableOpacity>
            );
          })}

          <Text style={styles.sectionLabel}>Contact</Text>
          <View style={styles.card}>
            <TextInput
              style={styles.field}
              placeholder="Your phone number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              placeholderTextColor={colors.textTertiary}
            />
            <TextInput
              style={[styles.field, styles.messageField]}
              placeholder="Message (optional)"
              value={message}
              onChangeText={setMessage}
              multiline
              placeholderTextColor={colors.textTertiary}
            />
          </View>

          {isPaid && (
            <View style={[styles.card, styles.agreement]}>
              <Text style={styles.agreementTitle}>Service agreement ({AGREEMENT_VERSION})</Text>
              {/* NOTE: This text needs legal review before launch. */}
              <Text style={styles.agreementText}>{AGREEMENT_TEXT}</Text>
              <TextInput
                style={[styles.field, styles.legalField]}
                placeholder="Your full legal name"
                value={legalName}
                onChangeText={setLegalName}
                autoCapitalize="words"
                placeholderTextColor={colors.textTertiary}
              />
              <View style={styles.switchRow}>
                <Switch
                  value={agreed}
                  onValueChange={setAgreed}
                  trackColor={{ true: colors.primary, false: colors.surfaceHover }}
                  thumbColor={colors.surface}
                />
                <Text style={styles.switchLabel}>I have read and agree to the 5% service fee</Text>
              </View>
            </View>
          )}

          {error && (
            <View style={styles.errorBox}>
              <Text style={styles.errorText}>{error}</Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.btn, styles.btnGold, createLead.isPending && styles.btnBusy]}
            onPress={handleSubmit}
            disabled={createLead.isPending}
            activeOpacity={0.85}
          >
            {createLead.isPending
              ? <ActivityIndicator color={colors.onAccent} />
              : <Text style={styles.btnGoldText}>Submit request</Text>}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const cardSurface = (colors: LegacyColors) =>
  ({
  backgroundColor: colors.surface,
  borderRadius: 16,
  }) as const;

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  inner: { padding: 16, paddingBottom: 32 },
  card: { ...cardSurface(colors), padding: 16, marginBottom: 14, gap: 12 },

  propTitle: { fontFamily: fonts.serif, fontSize: 19, lineHeight: 25, color: colors.textPrimary },
  propPlace: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  propSub: { flex: 1, fontSize: 13, fontFamily: fonts.sans, color: colors.textSecondary },

  sectionLabel: {
    fontSize: 11,
    fontFamily: fonts.sansSemi,
    letterSpacing: 0.9,
    textTransform: 'uppercase',
    color: colors.textSecondary,
    marginTop: 6,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  typeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 54,
    paddingHorizontal: 16,
    borderRadius: 14,
    marginBottom: 8,
    gap: 14,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  typeRowActive: { backgroundColor: colors.primaryLight, borderColor: colors.primary },
  radio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: colors.textDisabled,
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioActive: { borderColor: colors.primary },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: colors.primary },
  typeLabel: { flex: 1, fontSize: 15, fontFamily: fonts.sans, color: colors.textPrimary },
  typeLabelActive: { fontFamily: fonts.sansSemi, color: colors.primary },

  field: {
    minHeight: 50,
    borderRadius: 12,
    paddingHorizontal: 14,
    fontSize: 15,
    fontFamily: fonts.sans,
    color: colors.textPrimary,
    backgroundColor: colors.surfaceSubtle,
  },
  messageField: { minHeight: 96, paddingTop: 12, textAlignVertical: 'top' },
  legalField: { backgroundColor: colors.surface },

  agreement: { backgroundColor: colors.warningSoft },
  agreementTitle: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.warningText },
  agreementText: { fontSize: 13, lineHeight: 20, fontFamily: fonts.sans, color: colors.warningText },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 4 },
  switchLabel: { flex: 1, fontSize: 13, lineHeight: 19, fontFamily: fonts.sansMedium, color: colors.warningText },

  errorBox: { backgroundColor: colors.errorSoft, borderRadius: 12, padding: 12, marginBottom: 14 },
  errorText: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.errorText },

  btn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    marginTop: 4,
  },
  btnBusy: { opacity: 0.6 },
  btnText: { fontSize: 16, fontFamily: fonts.sansSemi, color: colors.onPrimary },
  btnGold: { backgroundColor: colors.accent },
  btnGoldText: { fontSize: 16, fontFamily: fonts.sansSemi, color: colors.onAccent },

  successBox: { flex: 1, padding: 32, alignItems: 'center', justifyContent: 'center', gap: 8 },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  successTitle: { fontFamily: fonts.serif, fontSize: 26, color: colors.textPrimary },
  successRef: { fontSize: 13, fontFamily: fonts.sansMedium, color: colors.textSecondary },
  successText: {
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.sans,
    color: colors.textSecondary,
    textAlign: 'center',
    marginBottom: 16,
  },
});
