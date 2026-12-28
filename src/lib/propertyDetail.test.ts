import { formatDate } from './format';
import type { Listing } from './listing';
import {
  keyFacts, onlyCityKnown, pageIndex, possessionLabel, repeatsText, restatesArea, sentenceCase, shareText,
  statedText, verificationChecks,
} from './propertyDetail';

describe('shareText', () => {
  const auctionDate = '2026-12-31T11:00:00Z';
  const l = {
    title: 'Bank Foreclosure Asset', routeKey: 'sbi-chennai-1', locationLine: 'Chennai, Tamil Nadu',
    bankName: 'State Bank of India', reservePrice: 1000000, auctionDate,
  } as Listing;

  it('says which property, and links to it when the website address is set', () => {
    expect(shareText(l, 'https://example.com')).toBe([
      'Bank Foreclosure Asset', 'Chennai, Tamil Nadu', 'State Bank of India', 'Reserve price ₹10,00,000',
      `Auction ${formatDate(auctionDate, true)}`, 'https://example.com/properties/sbi-chennai-1',
    ].join('\n'));
  });

  it('leaves out what was not stated, and the link when there is no website', () => {
    const bare = { ...l, locationLine: '', bankName: 'Not available', reservePrice: null, auctionDate: null };
    expect(shareText(bare, '')).toBe('Bank Foreclosure Asset');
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
  it('shows an area once when the built-up text only restates it', () => {
    expect(keyFacts({ ...none, areaSqft: 27215.56, builtUpArea: '27215.56 sq feet' }).map((f) => f.kind)).toEqual(['area']);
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

describe('onlyCityKnown', () => {
  it('is true when the address only names the district and state', () => {
    expect(onlyCityKnown('Chennai, Tamil Nadu', 'Chennai', 'Tamil Nadu')).toBe(true);
    expect(onlyCityKnown('', null, null)).toBe(true);
  });
  it('is false once the address names something finer', () => {
    expect(onlyCityKnown('No.74 Thuvarasi Village, Chennai, Tamil Nadu', 'Chennai', 'Tamil Nadu')).toBe(false);
    expect(onlyCityKnown('Anna Nagar', null, null)).toBe(false);
  });
});

describe('restatesArea', () => {
  it.each(['765.70 sq ft', '765.7 Sq.Ft.', '766 SFT', '765.70 square feet'])('is true for the bare figure %p', (text) => {
    expect(restatesArea(text, 765.7)).toBe(true);
  });
  it('is false when the text adds anything, or the figure differs', () => {
    expect(restatesArea('765.70 sq ft carpet area', 765.7)).toBe(false);
    expect(restatesArea('900 sq ft', 765.7)).toBe(false);
    expect(restatesArea('2 acres of land', 87120)).toBe(false);
    expect(restatesArea('765.70 sq ft', null)).toBe(false);
    expect(restatesArea(null, 765.7)).toBe(false);
  });
});
