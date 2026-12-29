// Phone verification by SMS code (Supabase "phone change" OTP). Pure helpers; the calls live in
// the profile screen. SMS only sends once Phone is enabled with an SMS provider in Supabase Auth.

/** True when Supabase has confirmed this exact number for the user (it stores it without "+"). */
export function isPhoneVerified(
  user: { phone?: string; phone_confirmed_at?: string } | null | undefined,
  e164: string,
): boolean {
  const digits = (p: string) => p.replace(/^\+/, '');
  return !!user?.phone_confirmed_at && !!user.phone && digits(user.phone) === digits(e164);
}

/** True only when Supabase's public auth settings say Phone is on, so unknown means off. */
export function smsEnabled(settings: unknown): boolean {
  return (settings as { external?: { phone?: unknown } } | null)?.external?.phone === true;
}

/** User-facing text for a failed "Get OTP" or "Verify". */
export function otpErrorMessage(error: { code?: string; message?: string } | null | undefined): string {
  const notSetUp = "SMS codes aren't set up yet. Save your number now and verify it later.";
  // Changing a phone with no provider set up answers a generic code, so only the text tells.
  if (/unable to get sms provider/i.test(error?.message ?? '')) return notSetUp;
  switch (error?.code) {
    case 'phone_provider_disabled':
      return notSetUp;
    case 'sms_send_failed':
      return "Couldn't send the SMS. Check the number and try again.";
    case 'over_sms_send_rate_limit':
    case 'over_request_rate_limit':
      return 'Too many codes requested. Wait a minute and try again.';
    case 'otp_expired':
      return 'That code is wrong or has expired. Request a new one.';
    case 'phone_exists':
      return 'This number is already linked to another account.';
    default:
      return error?.message || 'Something went wrong. Try again.';
  }
}
