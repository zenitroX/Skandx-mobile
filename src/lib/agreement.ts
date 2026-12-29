// The paid-assistance agreement: accepted when a request is sent, and shown again on the request.
import type { InquiryType } from './types';

/** Inquiry types that require the 5% service agreement (every type except GENERAL_GUIDANCE). */
export const PAID_TYPES: InquiryType[] = [
  'PHYSICAL_INSPECTION',
  'DOCUMENT_REVIEW',
  'LEGAL_COORDINATION',
  'AUCTION_GUIDANCE',
  'COMPLETE_ASSISTANCE',
];

/** Agreement text version v1.1-proposed. Subject to legal sign-off before launch. */
export const AGREEMENT_VERSION = 'v1.1-proposed';
export const AGREEMENT_TEXT =
  "I agree that if I proceed with purchasing this property with Skandaxis's assistance, Skandaxis will be entitled to a service fee of 5% of the final hammer price at auction. This agreement is in effect once I submit this request and choose a paid assistance type.";
