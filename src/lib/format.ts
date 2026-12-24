// Indian number and price formatting (lakh / crore grouping).
// Written for the mobile app; keep the output consistent with the web app's
// formatIndianNumber.js (that file was not available when this was written).

import { istDay } from './display';

/** Parse a number that may arrive as a string from PostgREST. Returns null if not finite. */
export function toNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'string') {
    const n = Number(value.replace(/[₹,\s]/g, ''));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

/** 2500000 -> "25,00,000" (Indian digit grouping). */
export function formatIndianNumber(value: number, maxFractionDigits = 0): string {
  const negative = value < 0;
  const fixed = Math.abs(value).toFixed(maxFractionDigits);
  let [intPart, frac] = fixed.split('.');
  if (frac) {
    frac = frac.replace(/0+$/, '');
  }
  let grouped = intPart;
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3);
    const rest = intPart.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');
    grouped = `${rest},${last3}`;
  }
  return `${negative ? '-' : ''}${grouped}${frac ? `.${frac}` : ''}`;
}

/** Full rupee amount: "₹25,00,000". Null/undefined -> "—". */
export function formatINR(value: unknown): string {
  const n = toNumber(value);
  if (n === null) return '—';
  return `₹${formatIndianNumber(Math.round(n))}`;
}

/** Compact rupee amount: "₹25 L", "₹1.25 Cr", "₹85,000". */
export function formatINRCompact(value: unknown): string {
  const n = toNumber(value);
  if (n === null) return '—';
  const abs = Math.abs(n);
  if (abs >= 1e7) return `₹${formatIndianNumber(n / 1e7, 2)} Cr`;
  if (abs >= 1e5) return `₹${formatIndianNumber(n / 1e5, 2)} L`;
  return `₹${formatIndianNumber(Math.round(n))}`;
}

const DATE_FMT: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
const DATETIME_FMT: Intl.DateTimeFormatOptions = { ...DATE_FMT, hour: 'numeric', minute: '2-digit' };

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function formatDate(value: string | null | undefined, withTime = false): string {
  const d = parseDate(value);
  if (!d) return '—';
  return d.toLocaleString('en-IN', { ...(withTime ? DATETIME_FMT : DATE_FMT), timeZone: 'Asia/Kolkata' });
}

/** "Today", "Tomorrow", "In 5 days", "Ended". */
export function countdownLabel(value: string | null | undefined, now: Date = new Date()): string | null {
  const d = parseDate(value);
  if (!d) return null;
  const ms = d.getTime() - now.getTime();
  if (ms < 0) return 'Ended';
  // Calendar days in India, as the listing cards count them (not 24-hour blocks).
  const days = istDay(d) - istDay(now);
  if (days === 0) {
    const hours = Math.floor(ms / 3_600_000);
    return hours <= 0 ? 'Less than an hour' : `In ${hours} h`;
  }
  if (days === 1) return 'Tomorrow';
  return `In ${days} days`;
}

export type CountdownTone = 'urgent' | 'upcoming' | 'ended';

/** Colour group for an auction date: less than 8 full days away is urgent. */
export function countdownTone(value: string | null | undefined, now: Date = new Date()): CountdownTone | null {
  const d = parseDate(value);
  if (!d) return null;
  const ms = d.getTime() - now.getTime();
  if (ms < 0) return 'ended';
  return Math.floor(ms / 86_400_000) <= 7 ? 'urgent' : 'upcoming';
}

export function titleCase(value: string | null | undefined): string {
  if (!value) return '';
  return value
    .toLowerCase()
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}
