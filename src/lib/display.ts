// Display rules copied from the website (skandx-frontend), as plain functions so they run in Jest.

export type AuctionTone = 'closed' | 'today' | 'soon' | 'later';

export interface AuctionStatus {
  text: string;
  tone: AuctionTone;
}

const DAY_MS = 86_400_000;
const IST_OFFSET_MS = 5.5 * 3_600_000;

/** Whole days since the epoch for the calendar date in India. */
export function istDay(d: Date): number {
  return Math.floor((d.getTime() + IST_OFFSET_MS) / DAY_MS);
}

/**
 * The watchlist pill: "Auction closed", "Today", "In 3 days" (amber within a week),
 * "In 19 days". Counted in Indian calendar days, so an auction at 10 am tomorrow is
 * "In 1 day" even when it is late at night now.
 */
export function auctionStatus(value: string | null | undefined, now: Date = new Date()): AuctionStatus | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  const days = istDay(d) - istDay(now);
  if (days < 0) return { text: 'Auction closed', tone: 'closed' };
  if (days === 0) return { text: 'Today', tone: 'today' };
  const text = `In ${days} day${days === 1 ? '' : 's'}`;
  return { text, tone: days <= 7 ? 'soon' : 'later' };
}

/** "Good morning" / "Good afternoon" / "Good evening", by the time in India. */
export function greeting(now: Date = new Date()): string {
  const hour = new Date(now.getTime() + IST_OFFSET_MS).getUTCHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

/** First word of the full name, else the part of the email before "@", else null. */
export function firstName(fullName: string | null | undefined, email: string | null | undefined): string | null {
  const name = fullName?.trim().split(/\s+/)[0];
  if (name) return name;
  const local = email?.split('@')[0]?.trim();
  return local || null;
}

/** "Physical possession", "Symbolic possession", or "Possession as per notice". */
export function possessionLine(type: string | null | undefined): string {
  const t = type?.trim().toUpperCase();
  if (t === 'PHYSICAL') return 'Physical possession';
  if (t === 'SYMBOLIC') return 'Symbolic possession';
  return 'Possession as per notice';
}

export interface BuyerProfile {
  name: string | null;
  phone: string | null;
  city: string | null;
  /** Saved asset type; "All" means every type. */
  assetType: string | null;
  budget: string | null;
  avatarUrl: string | null;
  /** Phone and city on file: the website's "Verified bidder" (otherwise "Profile incomplete"). */
  complete: boolean;
}

const text = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/**
 * Read the buyer's profile from Supabase `user_metadata`, which the website and this app share.
 * The website saves `name`, `city`, `preferredAssetType` and `preferredBudget`; older app builds
 * saved `full_name`, `preferred_asset_type` and `budget`, so both spellings are read.
 */
export function buyerProfile(meta: Record<string, unknown> | null | undefined): BuyerProfile {
  const m = meta ?? {};
  const avatar = text(m.avatar_url) ?? text(m.picture);
  const phone = text(m.phone);
  const city = text(m.city);
  return {
    name: text(m.name) ?? text(m.full_name),
    phone,
    city,
    assetType: text(m.preferredAssetType) ?? text(m.preferred_asset_type),
    budget: text(m.preferredBudget) ?? text(m.budget),
    avatarUrl: avatar && /^https?:\/\//i.test(avatar) ? avatar : null,
    complete: !!phone && !!city,
  };
}

/** "All types", the saved type, or "Not set". */
export const assetTypeLabel = (assetType: string | null): string =>
  assetType === 'All' ? 'All types' : (assetType ?? 'Not set');
