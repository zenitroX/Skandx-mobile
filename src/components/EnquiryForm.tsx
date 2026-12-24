// Inline enquiry form for the property detail screen. Validation, request body and
// error text live in src/lib/enquiry.ts; this file only holds state and layout.
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { AuthField } from '@/components/AuthField';
import { useCreateLead } from '@/hooks/queries';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { buyerProfile } from '@/lib/display';
import {
  buildLeadBody, enquiryErrorMessage, isSignInError, MESSAGE_MAX, validateEnquiry,
  type EnquiryErrors, type EnquiryValues,
} from '@/lib/enquiry';
import { fonts } from '@/lib/typography';
import { useAuth } from '@/providers/AuthProvider';

type Property = { id: string; title: string };

export function EnquiryForm({ property }: { property: Property }) {
  const styles = useLegacyStyles(makeStyles);
  const { user, profile } = useAuth();

  if (!user) {
    return (
      <View style={styles.card}>
        <Text style={styles.heading}>Enquire about this property</Text>
        <Text style={styles.body}>Sign in to send an enquiry and we&apos;ll call you back.</Text>
        <Pressable style={styles.btn} onPress={() => router.push('/auth/sign-in')} accessibilityRole="button">
          <Text style={styles.btnText}>Sign in to send an enquiry</Text>
        </Pressable>
      </View>
    );
  }

  // Keyed by user so a different account starts with its own prefilled details.
  return (
    <SignedInForm
      key={user.id}
      property={property}
      initial={{ name: buyerProfile(profile).name ?? '', phone: profile.phone ?? '', message: '' }}
    />
  );
}

function SignedInForm({ property, initial }: { property: Property; initial: EnquiryValues }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const createLead = useCreateLead();
  const [values, setValues] = useState<EnquiryValues>(initial);
  const [errors, setErrors] = useState<EnquiryErrors>({});
  const [attempted, setAttempted] = useState(false);
  const [submitError, setSubmitError] = useState<{ message: string; signIn: boolean } | null>(null);
  const [sent, setSent] = useState<{ leadCode: string; phone: string } | null>(null);
  const pending = createLead.isPending;

  function update(field: keyof EnquiryValues, text: string) {
    const next = { ...values, [field]: text };
    setValues(next);
    // After the first submit, re-check as the user types so errors clear once fixed.
    if (attempted) {
      const res = validateEnquiry(next);
      setErrors(res.ok ? {} : res.errors);
    }
  }

  async function submit() {
    if (pending) return;
    setAttempted(true);
    setSubmitError(null);
    const res = validateEnquiry(values);
    if (!res.ok) {
      setErrors(res.errors);
      return;
    }
    setErrors({});
    try {
      const out = await createLead.mutateAsync(buildLeadBody(property, res.value));
      setSent({ leadCode: out.leadCode, phone: res.value.phone });
    } catch (e) {
      // Typed values stay in state, so the user can retry without re-entering anything.
      setSubmitError({ message: enquiryErrorMessage(e), signIn: isSignInError(e) });
    }
  }

  if (sent) {
    return (
      <View style={styles.card} accessibilityLiveRegion="polite">
        <Text style={styles.heading}>Enquiry sent</Text>
        {sent.leadCode ? <Text style={styles.ref}>Reference: {sent.leadCode}</Text> : null}
        <Text style={styles.body}>
          We&apos;ll call you on {sent.phone}. You can track it in Profile → Requests.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.card}>
      <Text style={styles.heading}>Enquire about this property</Text>
      <View style={styles.property}>
        <Text style={styles.propertyLabel}>Property</Text>
        <Text style={styles.propertyTitle} numberOfLines={2}>{property.title}</Text>
      </View>

      <AuthField
        label="Name"
        value={values.name}
        onChangeText={(t) => update('name', t)}
        placeholder="Your full name"
        autoCapitalize="words"
        autoComplete="name"
        textContentType="name"
        maxLength={100}
        editable={!pending}
      />
      {errors.name ? <Text style={styles.fieldError}>{errors.name}</Text> : null}

      <AuthField
        label="Mobile number"
        value={values.phone}
        onChangeText={(t) => update('phone', t)}
        placeholder="98765 43210"
        keyboardType="phone-pad"
        autoComplete="tel"
        textContentType="telephoneNumber"
        maxLength={18}
        editable={!pending}
      />
      {errors.phone ? <Text style={styles.fieldError}>{errors.phone}</Text> : null}

      <Text style={styles.label}>Message (optional)</Text>
      <TextInput
        style={styles.message}
        value={values.message}
        onChangeText={(t) => update('message', t)}
        placeholder="Anything you'd like us to know"
        placeholderTextColor={colors.textDisabled}
        multiline
        maxLength={MESSAGE_MAX}
        textAlignVertical="top"
        editable={!pending}
      />
      <Text style={styles.counter}>{values.message.length} / {MESSAGE_MAX}</Text>
      {errors.message ? <Text style={styles.fieldError}>{errors.message}</Text> : null}

      {submitError ? (
        <View style={styles.errorBox} accessibilityLiveRegion="polite">
          <Text style={styles.errorText}>{submitError.message}</Text>
          {submitError.signIn ? (
            <Pressable onPress={() => router.push('/auth/sign-in')} accessibilityRole="link" hitSlop={8}>
              <Text style={styles.errorLink}>Sign in</Text>
            </Pressable>
          ) : null}
        </View>
      ) : null}

      <Pressable
        style={[styles.btn, pending && styles.btnBusy]}
        onPress={submit}
        disabled={pending}
        accessibilityRole="button"
        accessibilityState={{ disabled: pending, busy: pending }}
      >
        {pending ? <ActivityIndicator color={colors.primary} /> : <Text style={styles.btnText}>Send enquiry</Text>}
      </Pressable>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  card: { marginTop: 24, padding: 16, borderRadius: 16, backgroundColor: colors.surface },
  heading: { fontFamily: fonts.serif, fontSize: 20, color: colors.textPrimary, marginBottom: 12 },
  body: { fontFamily: fonts.sans, fontSize: 14, lineHeight: 21, color: colors.textSecondary, marginBottom: 12 },
  ref: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.primary, marginBottom: 8 },
  property: { backgroundColor: colors.primaryLight, borderRadius: 12, padding: 12, marginBottom: 16 },
  propertyLabel: { fontFamily: fonts.sansMedium, fontSize: 12, color: colors.primary, marginBottom: 2 },
  propertyTitle: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.primary },
  label: { fontFamily: fonts.sansSemi, fontSize: 14, color: colors.textPrimary, marginBottom: 8 },
  fieldError: { fontFamily: fonts.sans, fontSize: 13, color: colors.error, marginTop: -8, marginBottom: 12 },
  message: {
    minHeight: 110,
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: colors.surfaceHover,
    fontFamily: fonts.sans,
    fontSize: 15,
    color: colors.textPrimary,
  },
  counter: { alignSelf: 'flex-end', fontFamily: fonts.sans, fontSize: 12, color: colors.textTertiary, marginTop: 6, marginBottom: 12, fontVariant: ['tabular-nums'] },
  errorBox: { backgroundColor: colors.errorSoft, borderRadius: 12, padding: 12, marginBottom: 12, gap: 6 },
  errorText: { fontFamily: fonts.sans, fontSize: 13, lineHeight: 19, color: colors.error },
  errorLink: { fontFamily: fonts.sansSemi, fontSize: 13, color: colors.primary },
  // Outline, not filled: on the detail screen the bid button is the one primary action.
  btn: { borderWidth: 1.5, borderColor: colors.primary, borderRadius: 26, height: 52, alignItems: 'center', justifyContent: 'center' },
  btnBusy: { opacity: 0.7 },
  btnText: { fontFamily: fonts.sansSemi, fontSize: 16, color: colors.primary },
});
