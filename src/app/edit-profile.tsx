// Edit profile: name, mobile number (verified by SMS code when Supabase can send one) and the buying criteria (preferred
// location, asset type and budget). Opened from Profile; saving returns there.
import { Redirect, router } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Ionicons } from '@/components/Ionicons';
import { LocationMapPreview } from '@/components/LocationMapPreview';
import { useSiteSettings, useSmsEnabled } from '@/hooks/queries';
import { type Coords, useCurrentPlace } from '@/hooks/useCurrentPlace';
import { assetTypeLabel, buyerProfile } from '@/lib/display';
import { parseIndianMobile, parsePhone } from '@/lib/phone';
import { isPhoneVerified, otpErrorMessage } from '@/lib/phoneOtp';
import { locationFailureMessage, PLACE_MAX } from '@/lib/place';
import { supabase } from '@/lib/supabase';
import { fonts } from '@/lib/typography';
import { type ProfileMetadata, useAuth } from '@/providers/AuthProvider';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';

export default function EditProfileScreen() {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const insets = useSafeAreaInsets();
  // Keeps the fields above the keyboard; the offset accounts for the stack header.
  const headerHeight = useHeaderHeight();
  const { user, profile: meta, updateProfile } = useAuth();
  const profile = buyerProfile(meta);
  const [name, setName] = useState(profile.name ?? '');
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [city, setCity] = useState(profile.city ?? '');
  const [assetType, setAssetType] = useState(profile.assetType);
  const [budget, setBudget] = useState(profile.budget);
  const settings = useSiteSettings();
  const canText = useSmsEnabled();
  const [coords, setCoords] = useState<Coords | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const { detect, detecting } = useCurrentPlace();
  const [otpSent, setOtpSent] = useState(false);
  const [code, setCode] = useState('');
  const [otpBusy, setOtpBusy] = useState(false);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState<string | null>(null);

  if (!user) return <Redirect href="/(tabs)/profile" />;

  async function saveProfile() {
    setProfileError(null);
    let normalizedPhone: string | null = null;
    if (phone.trim()) {
      const parsed = parsePhone(phone);
      if (!parsed.valid) { setProfileError(parsed.error ?? 'Invalid phone.'); return; }
      normalizedPhone = parsed.e164;
    }
    setSaving(true);
    try {
      // The website reads `name`, older app builds `full_name`: keep both in step.
      const fullName = name.trim() || undefined;
      // An empty phone or location removes it (null), so the web app stops showing the old value.
      const update: ProfileMetadata = {
        name: fullName, full_name: fullName, phone: normalizedPhone, city: city.trim() || null,
        // The website's keys. Older app builds' keys are cleared, so an old value can't come back.
        preferredAssetType: assetType, preferred_asset_type: null,
        preferredBudget: budget, budget: null,
      };
      await updateProfile(update);
      if (router.canGoBack()) router.back();
      else router.replace('/(tabs)/profile');
    } catch (e: any) {
      setProfileError(e.message ?? 'Save failed.');
    } finally {
      setSaving(false);
    }
  }

  const parsedPhone = parseIndianMobile(phone);
  const phoneVerified = parsedPhone.valid && isPhoneVerified(user, parsedPhone.e164);

  // Supabase texts a code to the new number; verifying it confirms the number on the account.
  async function sendOtp() {
    if (!parsedPhone.valid) { setOtpError(parsedPhone.error ?? 'Enter a valid mobile number.'); return; }
    setOtpBusy(true);
    setOtpError(null);
    const { error } = await supabase.auth.updateUser({ phone: parsedPhone.e164 });
    setOtpBusy(false);
    if (error) setOtpError(otpErrorMessage(error));
    else { setOtpSent(true); setCode(''); }
  }

  async function verifyCode() {
    setOtpBusy(true);
    setOtpError(null);
    const { error } = await supabase.auth.verifyOtp({ phone: parsedPhone.e164, token: code, type: 'phone_change' });
    if (!error) {
      // Keep the profile number (read by the web app) in step with the verified one.
      await updateProfile({ phone: parsedPhone.e164 }).catch(() => undefined);
      setPhone(parsedPhone.e164);
      setOtpSent(false);
    }
    setOtpBusy(false);
    if (error) setOtpError(otpErrorMessage(error));
  }

  async function fillFromLocation() {
    setLocationNote(null);
    const result = await detect();
    if ('failure' in result) { setLocationNote(locationFailureMessage(result.failure)); return; }
    setCity(result.place);
    setCoords(result.coords);
  }

  return (
    <KeyboardAvoidingView style={styles.screen} behavior="padding" keyboardVerticalOffset={headerHeight}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.card}>
          {profileError && <Text style={styles.formError}>{profileError}</Text>}
          <TextInput style={styles.input} placeholder="Full name" placeholderTextColor={colors.textTertiary} value={name} onChangeText={setName} />

          {/* Phone, with SMS verification */}
          <View style={styles.fieldRow}>
            <TextInput
              style={[styles.input, styles.grow]}
              placeholder="Mobile number"
              placeholderTextColor={colors.textTertiary}
              value={phone}
              onChangeText={(t) => { setPhone(t); setOtpSent(false); setCode(''); setOtpError(null); }}
              keyboardType="phone-pad"
              autoComplete="tel"
            />
            {phoneVerified ? (
              <View style={styles.verified}>
                <Ionicons name="checkmark-circle" size={16} color={colors.successText} />
                <Text style={styles.verifiedText}>Verified</Text>
              </View>
            ) : canText && (
              <TouchableOpacity style={[styles.smallBtn, otpBusy && styles.dim]} onPress={sendOtp} disabled={otpBusy} accessibilityRole="button">
                <Text style={styles.smallBtnText}>{otpSent ? 'Resend' : 'Get OTP'}</Text>
              </TouchableOpacity>
            )}
          </View>
          {otpSent && !phoneVerified && (
            <View style={styles.fieldRow}>
              <TextInput
                style={[styles.input, styles.grow]}
                placeholder="6-digit code"
                placeholderTextColor={colors.textTertiary}
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, '').slice(0, 6))}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                maxLength={6}
              />
              <TouchableOpacity
                style={[styles.smallBtn, (otpBusy || code.length !== 6) && styles.dim]}
                onPress={verifyCode}
                disabled={otpBusy || code.length !== 6}
                accessibilityRole="button"
              >
                {otpBusy ? <ActivityIndicator size="small" color={colors.primary} /> : <Text style={styles.smallBtnText}>Verify</Text>}
              </TouchableOpacity>
            </View>
          )}
          {otpError && <Text style={styles.formError}>{otpError}</Text>}

          {/* Preferred location, typed or from the current position */}
          <TextInput
            style={styles.input}
            placeholder="Preferred location (city or district)"
            placeholderTextColor={colors.textTertiary}
            value={city}
            onChangeText={setCity}
            maxLength={PLACE_MAX}
          />
          <TouchableOpacity style={styles.locate} onPress={fillFromLocation} disabled={detecting} accessibilityRole="button">
            {detecting ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="locate-outline" size={16} color={colors.primary} />}
            <Text style={styles.locateText}>{detecting ? 'Finding your location…' : 'Use current location'}</Text>
          </TouchableOpacity>
          {locationNote && <Text style={styles.note}>{locationNote}</Text>}
          {coords && <LocationMapPreview coords={coords} title={city || undefined} />}

          <Choices
            label="Asset type"
            options={withSaved(['All', ...settings.asset_groups], profile.assetType)}
            value={assetType}
            onChange={setAssetType}
            show={assetTypeLabel}
          />
          <Choices label="Budget" options={withSaved(settings.budget_ranges, profile.budget)} value={budget} onChange={setBudget} />

          <TouchableOpacity style={[styles.primaryBtn, saving && styles.dim]} onPress={saveProfile} disabled={saving}>
            {saving ? <ActivityIndicator color={colors.onPrimary} /> : <Text style={styles.primaryBtnText}>Save Profile</Text>}
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

// A value saved elsewhere that is not in today's list is still offered, as on the website.
const withSaved = (list: string[], saved: string | null) => (saved && !list.includes(saved) ? [...list, saved] : list);

/** One pick from a list; tapping the picked one again clears it. */
function Choices({ label, options, value, onChange, show = (option) => option }: {
  label: string;
  options: string[];
  value: string | null;
  onChange(next: string | null): void;
  show?(option: string): string;
}) {
  const styles = useLegacyStyles(makeStyles);
  return (
    <View style={styles.group}>
      <Text style={styles.groupLabel}>{label}</Text>
      <View style={styles.chips}>
        {options.map((option) => {
          const on = option === value;
          return (
            <Pressable
              key={option}
              style={[styles.chip, on && styles.chipOn]}
              onPress={() => onChange(on ? null : option)}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.chipText, on && styles.chipTextOn]}>{show(option)}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  group: { gap: 8, marginTop: 6 },
  groupLabel: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.textSecondary },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.surfaceSubtle },
  chipOn: { backgroundColor: colors.primaryLight },
  chipText: { fontSize: 13, fontFamily: fonts.sans, color: colors.textPrimary },
  chipTextOn: { fontFamily: fonts.sansSemi, color: colors.primary },
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 16 },
  card: { backgroundColor: colors.surface, borderRadius: 16, padding: 14, gap: 10 },
  formError: { color: colors.error, fontSize: 13 },
  input: { height: 46, borderRadius: 10, paddingHorizontal: 14, fontSize: 14, fontFamily: fonts.sans, color: colors.textPrimary, backgroundColor: colors.surfaceSubtle },
  fieldRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  grow: { flex: 1 },
  dim: { opacity: 0.5 },
  smallBtn: { height: 46, minWidth: 88, paddingHorizontal: 14, borderRadius: 10, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  smallBtnText: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.primary },
  verified: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 10, borderRadius: 10, backgroundColor: colors.successSoft },
  verifiedText: { fontSize: 13, fontFamily: fonts.sansSemi, color: colors.successText },
  locate: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', paddingVertical: 4 },
  locateText: { fontSize: 14, fontFamily: fonts.sansSemi, color: colors.primary },
  note: { fontSize: 13, color: colors.textSecondary },
  primaryBtn: { height: 48, borderRadius: 12, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: 15, fontFamily: fonts.sansSemi, color: colors.onPrimary },
});
