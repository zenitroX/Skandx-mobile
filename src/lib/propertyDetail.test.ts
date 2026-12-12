import { countdownLabel } from './format';
import {
  auctionBadge, keyFacts, pageIndex, possessionLabel, repeatsText, sentenceCase, statedText, verificationChecks,
} from './propertyDetail';

describe('auctionBadge', () => {
  const now = new Date('2026-12-10T06:00:00Z');
  const at = (iso: string) => auctionBadge(countdownLabel(iso, now));
  it('reads naturally for each countdown', () => {
    expect(at('2026-12-18T11:00:00Z')).toBe('Auction in 8 days');
    expect(at('2026-12-11T08:00:00Z')).toBe('Auction tomorrow');
    expect(at('2026-12-10T11:00:00Z')).toBe('Auction in 5 h');
    expect(at('2026-12-10T06:30:00Z')).toBe('Auction within the hour');
    expect(at('2026-12-09T06:00:00Z')).toBe('Auction ended');
  });
  it('returns null without a date', () => {
    expect(auctionBadge(null)).toBeNull();
    expect(auctionBadge(countdownLabel(null, now))).toBeNull();
  });
});

describe('statedText', () => {
  it('keeps real text, trimmed', () => { expect(statedText('  Anna Nagar ')).toBe('Anna Nagar'); });
  it('drops empty and null', () => {
    expect(statedText('')).toBeNull();
    expect(statedText('   ')).toBeNull();
    expect(statedText(null)).toBeNull();
    expect(statedText(undefined)).toBeNull();
  });
  it('drops placeholders the source uses for missing data', () => {
    for (const v of ['Not available', 'NOT STATED', 'N/A', 'na', 'Nil', 'Unknown', '-', '—']) {
      expect(statedText(v)).toBeNull();
    }
  });
  it('does not drop text that only contains a placeholder word', () => {
    expect(statedText('Not available for inspection on Sundays')).toBe('Not available for inspection on Sundays');
  });
});

describe('sentenceCase', () => {
  it('turns snake case into a sentence', () => { expect(sentenceCase('legal_title_checked')).toBe('Legal title checked'); });
  it('lowers shouting', () => { expect(sentenceCase('IN_PROGRESS')).toBe('In progress'); });
  it('handles empty', () => { expect(sentenceCase('')).toBe(''); });
});

describe('possessionLabel', () => {
  it('labels physical and symbolic', () => {
    expect(possessionLabel('PHYSICAL')).toBe('Physical possession');
    expect(possessionLabel('symbolic')).toBe('Symbolic possession');
  });
  it('returns null when unknown or missing', () => {
    expect(possessionLabel('UNKNOWN')).toBeNull();
    expect(possessionLabel(null)).toBeNull();
  });
});

describe('verificationChecks', () => {
  it('reads one object per check, in the order sent', () => {
    const checks = verificationChecks({
      source_checked: { status: 'COMPLETED' },
      legal_title_checked: { status: 'COMPLETED', reviewed_at: '2026-12-08T09:08:38.235Z' },
      auction_details_checked: { status: 'PENDING' },
    });
    expect(checks).toEqual([
      { key: 'source_checked', label: 'Source checked', status: 'Completed', done: true, reviewedAt: null },
      { key: 'legal_title_checked', label: 'Legal title checked', status: 'Completed', done: true, reviewedAt: '2026-12-08T09:08:38.235Z' },
      { key: 'auction_details_checked', label: 'Auction details checked', status: 'Pending', done: false, reviewedAt: null },
    ]);
  });
  it('labels unknown checks from their key', () => {
    expect(verificationChecks({ site_visit_done: { status: 'VERIFIED' } })[0]).toMatchObject({ label: 'Site visit done', done: true });
  });
  it('skips checks without a status', () => {
    expect(verificationChecks({ source_checked: {}, legal_title_checked: { status: '  ' } })).toEqual([]);
  });
  it('falls back to the older flat shape', () => {
    expect(verificationChecks({ status: 'VERIFIED', reviewed_at: '2026-01-02' })).toEqual([
      { key: 'review', label: 'Listing review', status: 'Verified', done: true, reviewedAt: '2026-01-02' },
    ]);
  });
  it('returns nothing for empty or invalid input', () => {
    expect(verificationChecks({})).toEqual([]);
    expect(verificationChecks(null)).toEqual([]);
    expect(verificationChecks('COMPLETED')).toEqual([]);
    expect(verificationChecks([{ status: 'COMPLETED' }])).toEqual([]);
  });
});

describe('keyFacts', () => {
  const none = { areaSqft: null, builtUpArea: null, beds: null, baths: null, furnishing: null };
  it('returns nothing when the listing states nothing', () => { expect(keyFacts(none)).toEqual([]); });
  it('formats area with Indian grouping', () => {
    expect(keyFacts({ ...none, areaSqft: 827640.4 })).toEqual([{ kind: 'area', label: '8,27,640 sq ft' }]);
  });
  it('pluralises beds and baths', () => {
    expect(keyFacts({ ...none, beds: 1, baths: 2 }).map((f) => f.label)).toEqual(['1 bed', '2 baths']);
  });
  it('skips zero and placeholder values', () => {
    expect(keyFacts({ ...none, areaSqft: 0, beds: 0, builtUpArea: 'Not available', furnishing: 'N/A' })).toEqual([]);
  });
  it('keeps built-up area and furnishing text', () => {
    expect(keyFacts({ ...none, builtUpArea: '1,200 sq ft', furnishing: 'SEMI_FURNISHED' }).map((f) => f.label))
      .toEqual(['1,200 sq ft built-up', 'Semi furnished']);
  });
});

describe('pageIndex', () => {
  it('rounds to the nearest page', () => {
    expect(pageIndex(0, 300, 3)).toBe(0);
    expect(pageIndex(160, 300, 3)).toBe(1);
    expect(pageIndex(600, 300, 3)).toBe(2);
  });
  it('clamps overscroll', () => {
    expect(pageIndex(-40, 300, 3)).toBe(0);
    expect(pageIndex(1200, 300, 3)).toBe(2);
  });
  it('returns 0 before layout or with no pages', () => {
    expect(pageIndex(100, 0, 3)).toBe(0);
    expect(pageIndex(100, 300, 0)).toBe(0);
  });
});

describe('repeatsText', () => {
  it('matches text that differs only in spacing and case', () => {
    expect(repeatsText('2 acres  of land', ' 2 Acres of land ')).toBe(true);
  });
  it('does not match different or empty text', () => {
    expect(repeatsText('2 acres', '3 acres')).toBe(false);
    expect(repeatsText('', '')).toBe(false);
    expect(repeatsText(null, null)).toBe(false);
  });
});
