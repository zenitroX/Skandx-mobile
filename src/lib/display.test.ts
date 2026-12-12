import { assetTypeLabel, auctionStatus, buyerProfile, firstName, greeting, possessionLine } from './display';

// 11 Dec 2026, 10:50 pm in India (17:20 UTC).
const NOW = new Date('2026-12-11T17:20:00Z');

describe('auctionStatus', () => {
  it('is closed for an auction on an earlier day', () => {
    expect(auctionStatus('2026-12-10T05:00:00Z', NOW)).toEqual({ text: 'Auction closed', tone: 'closed' });
  });

  it('is "Today" for any time on the same Indian calendar day, even if it has passed', () => {
    expect(auctionStatus('2026-12-11T05:30:00Z', NOW)).toEqual({ text: 'Today', tone: 'today' });
  });

  it('counts calendar days, not 24-hour blocks', () => {
    // 10:30 am IST tomorrow is under 12 hours away but on the next day.
    expect(auctionStatus('2026-12-12T05:00:00Z', NOW)).toEqual({ text: 'In 1 day', tone: 'soon' });
  });

  it('is amber within a week and navy after', () => {
    expect(auctionStatus('2026-12-18T11:00:00Z', NOW)).toEqual({ text: 'In 7 days', tone: 'soon' });
    expect(auctionStatus('2026-12-31T05:00:00Z', NOW)).toEqual({ text: 'In 20 days', tone: 'later' });
  });

  it('returns null without a usable date', () => {
    expect(auctionStatus(null, NOW)).toBeNull();
    expect(auctionStatus('not a date', NOW)).toBeNull();
  });
});

describe('greeting', () => {
  it('uses the time in India', () => {
    expect(greeting(NOW)).toBe('Good evening');
    expect(greeting(new Date('2026-12-11T03:00:00Z'))).toBe('Good morning'); // 8:30 am IST
    expect(greeting(new Date('2026-12-11T08:00:00Z'))).toBe('Good afternoon'); // 1:30 pm IST
  });
});

describe('firstName', () => {
  it('prefers the first word of the full name', () => {
    expect(firstName('  Rajesh S ', 'r@example.com')).toBe('Rajesh');
  });

  it('falls back to the email name, then null', () => {
    expect(firstName('', 'buyer@example.com')).toBe('buyer');
    expect(firstName(null, null)).toBeNull();
  });
});

describe('possessionLine', () => {
  it('names known possession types and falls back to the notice', () => {
    expect(possessionLine('physical')).toBe('Physical possession');
    expect(possessionLine('SYMBOLIC')).toBe('Symbolic possession');
    expect(possessionLine('UNKNOWN')).toBe('Possession as per notice');
    expect(possessionLine(null)).toBe('Possession as per notice');
  });
});

describe('buyerProfile', () => {
  it('reads the keys the website saves', () => {
    const p = buyerProfile({
      name: 'Rajesh S',
      phone: '+917397614717',
      city: 'Quilam',
      preferredAssetType: 'All',
      preferredBudget: '₹25L – ₹75L',
      avatar_url: 'https://example.com/me.jpg',
    });
    expect(p).toEqual({
      name: 'Rajesh S',
      phone: '+917397614717',
      city: 'Quilam',
      assetType: 'All',
      budget: '₹25L – ₹75L',
      avatarUrl: 'https://example.com/me.jpg',
      complete: true,
    });
  });

  it('falls back to the older app keys and prefers the website name', () => {
    const p = buyerProfile({ full_name: 'Old Name', preferred_asset_type: 'Land', budget: 'Under ₹10 L' });
    expect(p.name).toBe('Old Name');
    expect(p.assetType).toBe('Land');
    expect(p.budget).toBe('Under ₹10 L');
    expect(buyerProfile({ name: 'New', full_name: 'Old' }).name).toBe('New');
  });

  it('is incomplete without a phone or a city, as on the website', () => {
    expect(buyerProfile({ name: 'A', phone: '1', city: '' }).complete).toBe(false);
    expect(buyerProfile({ name: 'A', city: 'Chennai' }).complete).toBe(false);
    expect(buyerProfile(null).complete).toBe(false);
  });

  it('only accepts an http(s) picture', () => {
    expect(buyerProfile({ picture: 'javascript:alert(1)' }).avatarUrl).toBeNull();
    expect(buyerProfile({ picture: 'https://example.com/a.png' }).avatarUrl).toBe('https://example.com/a.png');
  });
});

describe('assetTypeLabel', () => {
  it('names "All", keeps a saved type and marks a missing one', () => {
    expect(assetTypeLabel('All')).toBe('All types');
    expect(assetTypeLabel('Residential')).toBe('Residential');
    expect(assetTypeLabel(null)).toBe('Not set');
  });
});
