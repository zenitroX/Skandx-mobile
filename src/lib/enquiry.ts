// Enquiry form logic for the property detail screen. Kept free of React Native so it
// runs in Jest's node environment. Submits through POST /api/v1/leads (api.createLead).

import { parseIndianMobile } from './phone';
import type { CreateLeadBody } from './types';

export const NAME_MIN = 2;
export const NAME_MAX = 80;
export const MESSAGE_MAX = 1000;

/** Shown for HTTP 409: the backend allows one open request per user per property. */
export const DUPLICATE_REQUEST_MESSAGE =
  'You already have an open request for this property. See Profile → Requests.';

export interface EnquiryValues {
  name: string;
  phone: string;
  message: string;
}

export type EnquiryErrors = Partial<Record<keyof EnquiryValues, string>>;

/** Validated values, ready to send. */
export interface CleanEnquiry {
  name: string;
  /** Always "+91XXXXXXXXXX". */
  phone: string;
  /** Omitted when the user left the message empty. */
  message?: string;
}

export type EnquiryValidation =
  | { ok: true; value: CleanEnquiry }
  | { ok: false; errors: EnquiryErrors };

export function validateEnquiry(values: EnquiryValues): EnquiryValidation {
  const errors: EnquiryErrors = {};

  const name = values.name.trim();
  if (!name) errors.name = 'Enter your name';
  else if (name.length < NAME_MIN) errors.name = `Name must be at least ${NAME_MIN} characters`;
  else if (name.length > NAME_MAX) errors.name = `Name must be ${NAME_MAX} characters or fewer`;

  const phone = parseIndianMobile(values.phone);
  if (!phone.valid) errors.phone = phone.error ?? 'Enter a valid mobile number';

  const message = values.message.trim();
  if (message.length > MESSAGE_MAX) errors.message = `Message must be ${MESSAGE_MAX} characters or fewer`;

  if (Object.keys(errors).length > 0) return { ok: false, errors };
  return { ok: true, value: { name, phone: phone.e164, message: message || undefined } };
}

/** Request body for a free enquiry (GENERAL_GUIDANCE needs no service agreement). */
export function buildLeadBody(property: { id: string; title: string }, value: CleanEnquiry): CreateLeadBody {
  return {
    propertyId: property.id,
    propertyTitle: property.title,
    customerName: value.name,
    phone: value.phone,
    preferredContact: 'PHONE',
    inquiryType: 'GENERAL_GUIDANCE',
    message: value.message,
  };
}

/** True when the error means the user must sign in again. */
export function isSignInError(err: unknown): boolean {
  return (err as { status?: number } | null)?.status === 401;
}

/** User-facing text for a failed submit. */
export function enquiryErrorMessage(err: unknown): string {
  const e = err as { status?: number; message?: string; retryAfterSeconds?: number } | null;
  switch (e?.status) {
    case 409:
      return DUPLICATE_REQUEST_MESSAGE;
    case 429:
      return `Too many requests. Try again in ${e.retryAfterSeconds ?? 60} seconds.`;
    case 401:
      return 'Your session has expired. Please sign in again.';
    default:
      // Network failures (status 0) and 400s already carry a readable message.
      return e?.message || "Couldn't send your enquiry. Please try again.";
  }
}
