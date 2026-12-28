// Display helpers for the property detail screen. Plain functions so they run in Jest.
// DESIGN.md section 8: never imply a value the notice does not give. The price, auction date,
// location and bank say "Not stated"; other missing values are left off the page.

import { formatDate, formatIndianNumber, formatINR } from './format';
import type { Listing } from './listing';

export const NOT_STATED = 'Not stated';

const MISSING_TEXT = /^(not available|not stated|not applicable|n\/?a|nil|none|unknown|-+|—)$/i;

/** The trimmed text, or null when it is empty or a placeholder such as "Not available". */
export function statedText(value: string | null | undefined): string | null {
  const t = value?.trim();
  return t && !MISSING_TEXT.test(t) ? t : null;
}

/** What Share sends. Titles are often generic, so it also says where, how much and when. */
export function shareText(l: Listing, webUrl: string): string {
  return [
    l.title,
    statedText(l.locationLine),
    statedText(l.bankName),
    l.reservePrice != null && `Reserve price ${formatINR(l.reservePrice)}`,
    l.auctionDate && `Auction ${formatDate(l.auctionDate, true)}`,
    webUrl && `${webUrl}/properties/${l.routeKey}`,
  ].filter(Boolean).join('\n');
}

/** "LEGAL_TITLE_CHECKED" or "legal_title_checked" -> "Legal title checked". */
export function sentenceCase(value: string): string {
  const t = value.replace(/_/g, ' ').trim().toLowerCase();
  return t ? t[0].toUpperCase() + t.slice(1) : '';
}

/** "Physical possession" / "Symbolic possession", or null when unknown. */
export function possessionLabel(type: string | null | undefined): string | null {
  const t = type?.trim().toUpperCase();
  if (t === 'PHYSICAL') return 'Physical possession';
  if (t === 'SYMBOLIC') return 'Symbolic possession';
  return null;
}

export interface VerificationCheck {
  key: string;
  label: string;
  /** Status as sentence-case text, e.g. "Completed". */
  status: string;
  done: boolean;
  reviewedAt: string | null;
}

const CHECK_LABELS: Record<string, string> = {
  source_checked: 'Source checked',
  legal_title_checked: 'Legal title checked',
  auction_details_checked: 'Auction details checked',
};

const DONE_STATUSES = new Set(['COMPLETED', 'VERIFIED', 'PASSED', 'APPROVED', 'DONE']);

function check(key: string, label: string, raw: Record<string, unknown>): VerificationCheck | null {
  const status = typeof raw.status === 'string' ? raw.status.trim() : '';
  if (!status) return null;
  const reviewedAt = typeof raw.reviewed_at === 'string' && raw.reviewed_at.trim() ? raw.reviewed_at : null;
  return { key, label, status: sentenceCase(status), done: DONE_STATUSES.has(status.toUpperCase()), reviewedAt };
}

/**
 * Reads `verification_dimensions`. The API sends one object per check
 * ({ source_checked: { status, reviewed_at? }, ... }); older rows used a single
 * { status, reviewed_at }. Checks without a status are left out.
 */
export function verificationChecks(value: unknown): VerificationCheck[] {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  const dims = value as Record<string, unknown>;

  const checks: VerificationCheck[] = [];
  for (const [key, raw] of Object.entries(dims)) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) continue;
    const c = check(key, CHECK_LABELS[key] ?? sentenceCase(key), raw as Record<string, unknown>);
    if (c) checks.push(c);
  }
  if (checks.length === 0) {
    const flat = check('review', 'Listing review', dims);
    if (flat) checks.push(flat);
  }
  return checks;
}

export type KeyFactKind = 'area' | 'builtUp' | 'beds' | 'baths' | 'furnishing';

export interface KeyFact {
  kind: KeyFactKind;
  label: string;
}

const plural = (n: number, one: string) => `${formatIndianNumber(n)} ${one}${n === 1 ? '' : 's'}`;

/** Short facts for the chips under the title. Only values the listing states. */
export function keyFacts(
  listing: Pick<Listing, 'areaSqft' | 'builtUpArea' | 'beds' | 'baths' | 'furnishing'>,
): KeyFact[] {
  const facts: KeyFact[] = [];
  if (listing.areaSqft != null && listing.areaSqft > 0) {
    facts.push({ kind: 'area', label: `${formatIndianNumber(Math.round(listing.areaSqft))} sq ft` });
  }
  const builtUp = statedText(listing.builtUpArea);
  if (builtUp && !restatesArea(builtUp, listing.areaSqft)) facts.push({ kind: 'builtUp', label: `${builtUp} built-up` });
  if (listing.beds != null && listing.beds > 0) facts.push({ kind: 'beds', label: plural(listing.beds, 'bed') });
  if (listing.baths != null && listing.baths > 0) facts.push({ kind: 'baths', label: plural(listing.baths, 'bath') });
  const furnishing = statedText(listing.furnishing);
  if (furnishing) facts.push({ kind: 'furnishing', label: sentenceCase(furnishing) });
  return facts;
}

/** Which gallery page is showing, from the horizontal scroll offset. */
export function pageIndex(offsetX: number, pageWidth: number, count: number): number {
  if (!(pageWidth > 0) || count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, Math.round(offsetX / pageWidth)));
}

/** True when the address names nothing finer than the district and state, so a map can only guess. */
export function onlyCityKnown(address: string, district: string | null, state: string | null): boolean {
  const known = new Set([district, state].map((s) => s?.trim().toLowerCase()));
  return address.split(',').every((part) => !part.trim() || known.has(part.trim().toLowerCase()));
}

// "765.70 Sq.Ft." on its own: a size and nothing else.
const BARE_SQFT = /^([\d,]+(?:\.\d+)?)\s*(?:sq\.?\s*f(?:ee)?t|sft|square\s+f(?:ee)?t)\.?$/i;

/** True when the area text is only the figure the "sq ft" chip already shows. */
export function restatesArea(text: string | null, sqft: number | null | undefined): boolean {
  const m = BARE_SQFT.exec(text?.trim() ?? '');
  return !!m && sqft != null && Math.round(Number(m[1].replace(/,/g, ''))) === Math.round(sqft);
}

/** True when the description only repeats the area description, so it need not show twice. */
export function repeatsText(a: string | null | undefined, b: string | null | undefined): boolean {
  const norm = (s: string | null | undefined) => (s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
  return !!norm(a) && norm(a) === norm(b);
}
