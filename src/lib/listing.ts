// Normalises an API listing into the shape the screens use.
// Mirrors the intent of the web app's mapAuctionItem (frontend/src/data/api.js),
// except that missing photos are NOT filled with stock pictures, and stock pictures the
// backend fills in are dropped: the UI shows a labelled category placeholder instead, so
// buyers never mistake a stock image for the property.

import { titleCase, toNumber } from './format';
import type { ApiListing, Boundaries, TypeBucket, VerificationDimensions } from './types';

export interface Listing {
  id: string;
  slug: string | null;
  /** Id or slug to use in routes and share links. */
  routeKey: string;
  title: string;
  bankName: string | null;
  branchName: string | null;
  sourcePortal: string | null;
  noticePdfUrl: string | null;
  biddingPortalUrl: string | null;
  assetCategory: string | null;
  typeBucket: TypeBucket;
  possessionType: string | null;
  areaSqft: number | null;
  areaDescription: string | null;
  surveyNumbers: string[];
  pattaOrDoorNo: string | null;
  boundaries: Boundaries | null;
  locality: string | null;
  taluk: string | null;
  district: string | null;
  state: string | null;
  pincode: string | null;
  locationLine: string;
  /** Exact map pin, when staff have set one. */
  coords: { latitude: number; longitude: number } | null;
  reservePrice: number | null;
  previousReservePrice: number | null;
  priceDropPercentage: number | null;
  emdAmount: number | null;
  bidIncrement: number | null;
  auctionDate: string | null;
  emdLastDate: string | null;
  inspectionInfo: string | null;
  lastConfirmedAt: string | null;
  createdAt: string | null;
  reviewStatus: string | null;
  verification: VerificationDimensions | null;
  riskDisclosures: string[];
  /** Photo URLs (http/https): the real ones, or stock pictures when there are no real ones. */
  images: string[];
  hasPhotos: boolean;
  /** The photos are stock pictures, not the property: show the "Sample photo" tag. */
  samplePhotos: boolean;
  beds: number | null;
  baths: number | null;
  furnishing: string | null;
  projectName: string | null;
  builtUpArea: string | null;
  description: string | null;
}

/**
 * UI type bucket. Keep in sync with the backend's _ui_type_for_category and the web api.js:
 * commercial/office/shop -> commercial; plot/land/agricultural -> land;
 * industrial/shed/factory -> industrial; else residential.
 */
export function typeBucketFor(category: string | null | undefined): TypeBucket {
  const c = (category ?? '').toLowerCase();
  if (/commercial|office|shop/.test(c)) return 'commercial';
  if (/plot|land|agricultural/.test(c)) return 'land';
  if (/industrial|shed|factory/.test(c)) return 'industrial';
  return 'residential';
}

// shortcut: matches the stock-photo hosts the backend uses today; drop it once the API marks stock images.
const STOCK_PHOTO = /^https?:\/\/([^/]*\.)?(unsplash|pexels|pixabay)\.com\//i;
const PLACEHOLDER = /^(unknown|not available|n\/?a|null|none|-+)$/i;

/** True for empty values and the placeholders the scraper writes when it has no value ("Unknown", "Not available"). */
export function isPlaceholderValue(value: string | null | undefined): boolean {
  return !value || PLACEHOLDER.test(value.trim());
}

/**
 * One location line from scraped parts. Each part is split on commas; placeholders and repeats
 * (ignoring case) are dropped and all-lowercase names are title-cased:
 * ["Chennai, Chennai, Tamil Nadu", "Chennai", "Tamil Nadu"] -> "Chennai, Tamil Nadu".
 */
export function joinPlaceParts(parts: (string | null | undefined)[]): string {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const part of parts) {
    for (const raw of (part ?? '').split(',')) {
      const s = raw.trim();
      const key = s.toLowerCase();
      if (isPlaceholderValue(s) || seen.has(key)) continue;
      seen.add(key);
      out.push(s === key ? titleCase(s) : s);
    }
  }
  return out.join(', ');
}

/** The public auction site a bid link points to: "https://www.baanknet.com/x" -> "baanknet.com". */
export function portalHost(url: string | null | undefined): string | null {
  const m = /^https?:\/\/(?:www\.)?([^/:?#\s]+)/i.exec(url ?? '');
  return m ? m[1].toLowerCase() : null;
}

function str(value: unknown): string | null {
  if (typeof value === 'string') {
    const t = value.trim();
    return t ? t : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return null;
}

/**
 * Links from scraped data are opened on tap, so keep web links only (drops intent:, javascript:, file:).
 * A user part ("https://bank.com:x@evil.example") is dropped too: the label would name one host and the
 * tap would open another.
 */
function httpUrl(value: unknown): string | null {
  const s = str(value);
  const authority = s ? /^https?:\/\/([^/?#]*)/i.exec(s)?.[1] : undefined;
  return s && authority && !/[\s@\\]/.test(authority) ? s : null;
}

function parseJson(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function stringArray(value: unknown): string[] {
  const parsed = parseJson(value);
  if (Array.isArray(parsed)) {
    return parsed
      .map((item) => {
        if (typeof item === 'string' || typeof item === 'number') return str(item);
        if (item && typeof item === 'object') {
          const o = item as Record<string, unknown>;
          return str(o.text ?? o.title ?? o.description ?? o.label ?? o.value);
        }
        return null;
      })
      .filter((s): s is string => !!s);
  }
  const single = str(parsed);
  return single ? [single] : [];
}

function httpUrls(value: unknown): string[] {
  const parsed = parseJson(value);
  if (!Array.isArray(parsed)) return [];
  return parsed
    .map((item) => (typeof item === 'string' ? item : (item as { url?: unknown })?.url))
    .filter((u): u is string => typeof u === 'string' && /^https?:\/\//i.test(u.trim()))
    .map((u) => u.trim());
}

function objectOrNull<T>(value: unknown): T | null {
  const parsed = parseJson(value);
  return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? (parsed as T) : null;
}

export function mapListing(raw: ApiListing): Listing {
  const metadata = (raw.metadata ?? {}) as Record<string, unknown>;
  let images = httpUrls(raw.images);
  if (images.length === 0) images = httpUrls(metadata.images);
  images = Array.from(new Set(images));
  // Real photos win; stock pictures are only a fallback, tagged "Sample photo" on screen.
  const realImages = images.filter((u) => !STOCK_PHOTO.test(u));
  const samplePhotos = realImages.length === 0 && images.length > 0;
  if (!samplePhotos) images = realImages;

  const locality = str(raw.village_or_locality);
  const taluk = str(raw.taluk);
  const district = str(raw.district);
  const state = str(raw.state);
  const locationLine = joinPlaceParts([locality, taluk, district, state]);

  const boundaries = objectOrNull<Boundaries>(raw.boundaries);
  const hasBoundary = !!boundaries && ['north', 'south', 'east', 'west'].some((k) => str((boundaries as any)[k]));

  return {
    id: String(raw.id),
    slug: str(raw.slug),
    routeKey: str(raw.slug) ?? String(raw.id),
    title: str(raw.property_title) ?? str(raw.project_name) ?? 'Bank auction property',
    bankName: str(raw.bank_name),
    branchName: isPlaceholderValue(str(raw.branch_name)) ? null : str(raw.branch_name),
    sourcePortal: str(raw.source_portal),
    noticePdfUrl: httpUrl(raw.source_pdf_url),
    biddingPortalUrl: httpUrl(raw.bidding_portal_url),
    assetCategory: str(raw.asset_category),
    typeBucket: typeBucketFor(str(raw.asset_category) ?? str((raw as any).ui_type)),
    possessionType: str(raw.possession_type),
    areaSqft: toNumber(raw.area_sqft),
    areaDescription: str(raw.area_description),
    surveyNumbers: stringArray(raw.survey_numbers),
    pattaOrDoorNo: str(raw.patta_or_door_no),
    boundaries: hasBoundary ? boundaries : null,
    locality,
    taluk,
    district,
    state,
    pincode: str(raw.pincode),
    locationLine,
    coords: Number.isFinite(raw.latitude) && Number.isFinite(raw.longitude)
      ? { latitude: raw.latitude as number, longitude: raw.longitude as number }
      : null,
    reservePrice: toNumber(raw.reserve_price_inr),
    previousReservePrice: toNumber(raw.previous_reserve_price_inr),
    priceDropPercentage: toNumber(raw.price_drop_percentage),
    emdAmount: toNumber(raw.emd_amount_inr),
    bidIncrement: toNumber(raw.bid_increment_inr),
    auctionDate: str(raw.auction_date),
    emdLastDate: str(raw.emd_last_date),
    inspectionInfo: str(raw.inspection_date_info),
    lastConfirmedAt: str(raw.last_source_confirmed_at),
    createdAt: str(raw.created_at),
    reviewStatus: str(raw.review_status),
    verification: objectOrNull<VerificationDimensions>(raw.verification_dimensions),
    riskDisclosures: stringArray(raw.risk_disclosures),
    images,
    hasPhotos: images.length > 0,
    samplePhotos,
    beds: toNumber(raw.beds),
    baths: toNumber(raw.baths),
    furnishing: str(raw.furnishing),
    projectName: str(raw.project_name),
    builtUpArea: str(raw.built_up_area),
    description: str(raw.desc),
  };
}
