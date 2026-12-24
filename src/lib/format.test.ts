import { countdownLabel, countdownTone, formatDate, formatINR, formatINRCompact, formatIndianNumber, titleCase, toNumber } from './format';

describe('toNumber', () => {
  it('parses numbers as-is', () => { expect(toNumber(1234567)).toBe(1234567); });
  it('parses string integers', () => { expect(toNumber('2500000')).toBe(2500000); });
  it('returns null for empty string', () => { expect(toNumber('')).toBeNull(); });
  it('returns null for null', () => { expect(toNumber(null)).toBeNull(); });
  it('handles rupee-prefixed strings', () => { expect(toNumber('₹25,00,000')).toBe(2500000); });
});

describe('formatIndianNumber', () => {
  it('handles < 1000', () => { expect(formatIndianNumber(850)).toBe('850'); });
  it('handles 1000–99999', () => { expect(formatIndianNumber(50000)).toBe('50,000'); });
  it('handles lakhs', () => { expect(formatIndianNumber(2500000)).toBe('25,00,000'); });
  it('handles crores', () => { expect(formatIndianNumber(100000000)).toBe('10,00,00,000'); }); // 10 Cr
});

describe('formatINR', () => {
  it('formats zero', () => { expect(formatINR(0)).toBe('₹0'); });
  it('returns dash for null', () => { expect(formatINR(null)).toBe('—'); });
  it('formats 2.5M', () => { expect(formatINR(2500000)).toBe('₹25,00,000'); });
});

describe('formatINRCompact', () => {
  it('shows lakhs', () => { expect(formatINRCompact(500000)).toBe('₹5 L'); });
  it('shows crores', () => { expect(formatINRCompact(10000000)).toBe('₹1 Cr'); });
  it('shows below-lakh as full', () => { expect(formatINRCompact(85000)).toBe('₹85,000'); });
  it('returns dash for null', () => { expect(formatINRCompact(null)).toBe('—'); });
});

describe('formatDate', () => {
  it('formats a date', () => {
    const result = formatDate('2026-12-20T11:00:00+00:00');
    expect(result).toContain('2026');
    expect(result).toContain('Dec');
  });
  it('returns dash for null', () => { expect(formatDate(null)).toBe('—'); });
});

describe('countdownLabel', () => {
  const now = new Date('2026-12-10T00:00:00Z');
  it('returns "Ended" for past dates', () => { expect(countdownLabel('2026-12-09T00:00:00Z', now)).toBe('Ended'); });
  it('returns "Tomorrow" for next day', () => { expect(countdownLabel('2026-12-11T00:00:00Z', now)).toBe('Tomorrow'); });
  it('returns "In N days" for future', () => { expect(countdownLabel('2026-12-20T00:00:00Z', now)).toBe('In 10 days'); });
  it('returns null for null', () => { expect(countdownLabel(null, now)).toBeNull(); });
  // The listing card counts calendar days in India; the property page must say the same.
  it('counts Indian calendar days, not 24-hour blocks', () => {
    const night = new Date('2026-12-22T22:00:00+05:30');
    expect(countdownLabel('2026-12-31T16:30:00+05:30', night)).toBe('In 9 days');
    expect(countdownLabel('2026-12-23T09:00:00+05:30', night)).toBe('Tomorrow');
    expect(countdownLabel('2026-12-22T23:30:00+05:30', night)).toBe('In 1 h');
  });
});

describe('countdownTone', () => {
  const now = new Date('2026-12-11T00:00:00Z');
  it.each([
    ['2026-12-10T00:00:00Z', 'ended'],
    ['2026-12-11T05:00:00Z', 'urgent'],
    ['2026-12-18T23:00:00Z', 'urgent'],
    ['2026-12-19T01:00:00Z', 'upcoming'],
    [null, null],
  ])('%p -> %p', (value, expected) => expect(countdownTone(value, now)).toBe(expected));
});

describe('titleCase', () => {
  it('converts SNAKE_CASE', () => { expect(titleCase('GENERAL_GUIDANCE')).toBe('General Guidance'); });
  it('handles empty', () => { expect(titleCase('')).toBe(''); });
});
