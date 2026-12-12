// Phone parsing for Indian numbers. The backend only requires >= 7 characters;
// this validates more strictly for a better form experience.
// TODO: align with the web app's src/lib/phone.js (not available when this was written).

export interface ParsedPhone {
  valid: boolean;
  /** E.164 form when valid, e.g. "+919876543210"; otherwise the trimmed input. */
  e164: string;
  error?: string;
}

export function parsePhone(input: string): ParsedPhone {
  const raw = (input ?? '').trim();
  if (!raw) return { valid: false, e164: '', error: 'Enter your phone number' };

  const hasPlus = raw.startsWith('+');
  let digits = raw.replace(/\D/g, '');

  if (hasPlus) {
    if (digits.startsWith('91')) {
      digits = digits.slice(2);
    } else {
      // Non-Indian international number: accept a plausible E.164 length.
      if (digits.length >= 8 && digits.length <= 15) return { valid: true, e164: `+${digits}` };
      return { valid: false, e164: raw, error: 'Enter a valid phone number' };
    }
  } else if (digits.length === 12 && digits.startsWith('91')) {
    digits = digits.slice(2);
  } else if (digits.length === 11 && digits.startsWith('0')) {
    digits = digits.slice(1);
  }

  if (digits.length !== 10) return { valid: false, e164: raw, error: 'Enter a 10-digit mobile number' };
  if (!/^[6-9]/.test(digits)) return { valid: false, e164: raw, error: 'Indian mobile numbers start with 6, 7, 8 or 9' };
  return { valid: true, e164: `+91${digits}` };
}

/**
 * Indian mobile numbers only. Accepts 10 digits, or the same with a +91 or 0 prefix
 * (spaces and dashes allowed), and returns "+91XXXXXXXXXX". Foreign numbers are rejected.
 */
export function parseIndianMobile(input: string): ParsedPhone {
  const parsed = parsePhone(input);
  if (parsed.valid && !parsed.e164.startsWith('+91')) {
    return { valid: false, e164: (input ?? '').trim(), error: 'Enter an Indian mobile number' };
  }
  return parsed;
}
