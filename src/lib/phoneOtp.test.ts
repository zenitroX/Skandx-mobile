import { isPhoneVerified, otpErrorMessage, smsEnabled } from './phoneOtp';

describe('isPhoneVerified', () => {
  const confirmed = { phone: '919876543210', phone_confirmed_at: '2026-12-12T10:00:00Z' };

  it('matches the confirmed number with or without the plus sign', () => {
    expect(isPhoneVerified(confirmed, '+919876543210')).toBe(true);
  });

  it('is false for a different number, an unconfirmed one, or no user', () => {
    expect(isPhoneVerified(confirmed, '+919876543211')).toBe(false);
    expect(isPhoneVerified({ phone: '919876543210' }, '+919876543210')).toBe(false);
    expect(isPhoneVerified(null, '+919876543210')).toBe(false);
  });
});

describe('smsEnabled', () => {
  it('is true only when Supabase says Phone is on', () => {
    expect(smsEnabled({ external: { phone: true } })).toBe(true);
    // The live answer while no provider is set up: Phone off, but a provider name is still given.
    expect(smsEnabled({ external: { phone: false }, sms_provider: 'twilio' })).toBe(false);
    expect(smsEnabled({})).toBe(false);
    expect(smsEnabled(null)).toBe(false);
  });
});

describe('otpErrorMessage', () => {
  it('explains that SMS is not set up yet', () => {
    expect(otpErrorMessage({ code: 'phone_provider_disabled' })).toMatch(/aren't set up yet/);
    expect(otpErrorMessage({ code: 'unexpected_failure', message: 'Unable to get SMS provider' })).toMatch(/aren't set up yet/);
  });

  it('maps a wrong or expired code, and falls back to the server message', () => {
    expect(otpErrorMessage({ code: 'otp_expired' })).toMatch(/wrong or has expired/);
    expect(otpErrorMessage({ code: 'unknown', message: 'Boom' })).toBe('Boom');
    expect(otpErrorMessage(null)).toBe('Something went wrong. Try again.');
  });
});
