// Search filter state and its mapping to the API's AuctionFilters. Moved from the old Listings
// tab; pure, so it is unit tested.
import { formatINRCompact } from './format';
import type { AuctionFilters, TypeBucket } from './types';

// Reserve budget presets in rupees. The API filters on reserve_price_inr.
const LAKH = 100_000;
const CRORE = 10_000_000;
export const BUDGETS: { label: string; min?: number; max?: number }[] = [
  { label: 'Any budget' },
  { label: 'Under ₹10 L', max: 10 * LAKH },
  { label: '₹10 L – ₹25 L', min: 10 * LAKH, max: 25 * LAKH },
  { label: '₹25 L – ₹50 L', min: 25 * LAKH, max: 50 * LAKH },
  { label: '₹50 L – ₹1 Cr', min: 50 * LAKH, max: CRORE },
  { label: '₹1 Cr – ₹3 Cr', min: CRORE, max: 3 * CRORE },
  { label: 'Above ₹3 Cr', min: 3 * CRORE },
];

export const TYPE_OPTIONS: { bucket: TypeBucket; label: string }[] = [
  { bucket: 'residential', label: 'Residential' },
  { bucket: 'commercial', label: 'Commercial' },
  { bucket: 'land', label: 'Land / Plots' },
  { bucket: 'industrial', label: 'Industrial' },
];

export const DISTRICTS_COLLAPSED = 4;

export interface Filters {
  districts: string[];
  types: TypeBucket[];
  banks: string[];
  /** Index into BUDGETS (the filter modal's presets). */
  budget: number;
  /** Upper price from the bottom sheet's slider; overrides the preset's maximum when set. */
  maxPrice?: number;
}

export function filtersFromRoute(district?: string, type?: TypeBucket): Filters {
  return {
    districts: district ? [district] : [],
    types: type ? [type] : [],
    banks: [],
    budget: 0,
  };
}

export const activeCount = (f: Filters) =>
  f.districts.length + f.types.length + f.banks.length + (f.budget > 0 || f.maxPrice != null ? 1 : 0);

export interface FilterChip {
  key: string;
  label: string;
  /** The filters with only this chip's filter cleared. */
  remove: Filters;
}

/** One removable chip per active filter, in the order the filter sheet shows them. */
export function activeFilterChips(f: Filters): FilterChip[] {
  const chips: FilterChip[] = [];
  for (const d of f.districts) {
    chips.push({ key: `district:${d}`, label: d, remove: { ...f, districts: f.districts.filter((x) => x !== d) } });
  }
  for (const t of f.types) {
    const label = TYPE_OPTIONS.find((o) => o.bucket === t)?.label ?? t;
    chips.push({ key: `type:${t}`, label, remove: { ...f, types: f.types.filter((x) => x !== t) } });
  }
  for (const b of f.banks) {
    chips.push({ key: `bank:${b}`, label: b, remove: { ...f, banks: f.banks.filter((x) => x !== b) } });
  }
  if (f.budget > 0) {
    chips.push({ key: 'budget', label: BUDGETS[f.budget]?.label ?? 'Budget', remove: { ...f, budget: 0 } });
  }
  if (f.maxPrice != null) {
    chips.push({ key: 'maxPrice', label: `Up to ${formatINRCompact(f.maxPrice)}`, remove: { ...f, maxPrice: undefined } });
  }
  return chips;
}

export function toAuctionFilters(q: string, f: Filters): AuctionFilters {
  const budget = BUDGETS[f.budget] ?? BUDGETS[0];
  return {
    q: q.trim() || undefined,
    district: f.districts.length ? f.districts : undefined,
    type: f.types.length ? f.types : undefined,
    bank: f.banks.length ? f.banks : undefined,
    min_price: budget.min,
    max_price: f.maxPrice ?? budget.max,
  };
}
