import { isPlaceholderValue, joinPlaceParts, mapListing, portalHost, typeBucketFor } from './listing';
import type { ApiListing } from './types';

const base = { id: 42, slug: null } as unknown as ApiListing;

describe('typeBucketFor', () => {
  it.each([
    ['Commercial Office', 'commercial'],
    ['SHOP', 'commercial'],
    ['Agricultural Plot', 'land'],
    ['Land', 'land'],
    ['Factory Shed', 'industrial'],
    ['Flat', 'residential'],
    [null, 'residential'],
    [undefined, 'residential'],
  ])('maps %p to %p', (category, bucket) => {
    expect(typeBucketFor(category as string | null)).toBe(bucket);
  });
});

describe('mapListing', () => {
  it('falls back to id for the route key and a generic title', () => {
    const l = mapListing(base);
    expect(l.id).toBe('42');
    expect(l.routeKey).toBe('42');
    expect(l.title).toBe('Bank auction property');
  });

  it('prefers the slug for the route key', () => {
    const l = mapListing({ ...base, slug: 'villa-chennai' } as ApiListing);
    expect(l.routeKey).toBe('villa-chennai');
  });

  it('keeps only http(s) photo URLs, without repeats', () => {
    const l = mapListing({
      ...base,
      images: [{ url: 'https://cdn.example/a.jpg' }, 'javascript:alert(1)', 'ftp://x/y.png', 'https://cdn.example/a.jpg'],
    } as unknown as ApiListing);
    expect(l.images).toEqual(['https://cdn.example/a.jpg']);
    expect(l.hasPhotos).toBe(true);
    expect(l.samplePhotos).toBe(false);
  });

  it('reports no photos when there are none', () => {
    const l = mapListing({ ...base, images: '[]' } as unknown as ApiListing);
    expect(l.images).toEqual([]);
    expect(l.hasPhotos).toBe(false);
    expect(l.samplePhotos).toBe(false);
  });

  it('builds the location line without repeating a taluk equal to the locality', () => {
    const l = mapListing({
      ...base,
      village_or_locality: 'Anna Nagar',
      taluk: 'Anna Nagar',
      district: 'Chennai',
      state: 'Tamil Nadu',
    } as unknown as ApiListing);
    expect(l.locationLine).toBe('Anna Nagar, Chennai, Tamil Nadu');
  });

  it('prefers real photos and drops stock ones when both exist', () => {
    const l = mapListing({
      ...base,
      images: ['https://images.unsplash.com/photo-1?w=800', 'https://cdn.example/real.jpg'],
    } as unknown as ApiListing);
    expect(l.images).toEqual(['https://cdn.example/real.jpg']);
    expect(l.samplePhotos).toBe(false);
  });

  it('falls back to stock photos, marked as samples, when there are no real ones', () => {
    const l = mapListing({
      ...base,
      images: ['https://images.unsplash.com/photo-2', 'https://images.pexels.com/photos/3/x.jpg'],
    } as unknown as ApiListing);
    expect(l.images).toHaveLength(2);
    expect(l.hasPhotos).toBe(true);
    expect(l.samplePhotos).toBe(true);
  });

  it('removes repeated and Unknown segments from the location line', () => {
    const l = mapListing({
      ...base,
      village_or_locality: 'No.74 Thuvarasi Village, Chennai, Tamil Nadu',
      district: 'Chennai',
      state: 'Tamil Nadu',
    } as unknown as ApiListing);
    expect(l.locationLine).toBe('No.74 Thuvarasi Village, Chennai, Tamil Nadu');
  });

  it('drops a placeholder branch name', () => {
    expect(mapListing({ ...base, branch_name: 'Not available' } as unknown as ApiListing).branchName).toBeNull();
    expect(mapListing({ ...base, branch_name: 'Anna Nagar' } as unknown as ApiListing).branchName).toBe('Anna Nagar');
  });

  it('parses JSON-encoded string arrays and object entries', () => {
    const l = mapListing({
      ...base,
      survey_numbers: '["12/1", "12/2"]',
      risk_disclosures: [{ text: 'Tenant in occupation' }, '  ', null],
    } as unknown as ApiListing);
    expect(l.surveyNumbers).toEqual(['12/1', '12/2']);
    expect(l.riskDisclosures).toEqual(['Tenant in occupation']);
  });

  it('drops boundaries that have no direction filled in', () => {
    const empty = mapListing({ ...base, boundaries: { north: '  ' } } as unknown as ApiListing);
    expect(empty.boundaries).toBeNull();
    const filled = mapListing({ ...base, boundaries: { north: 'Road' } } as unknown as ApiListing);
    expect(filled.boundaries).toEqual({ north: 'Road' });
  });

  it('uses the ui_type fallback when asset_category is missing', () => {
    const l = mapListing({ ...base, ui_type: 'Industrial shed' } as unknown as ApiListing);
    expect(l.typeBucket).toBe('industrial');
  });
});

describe('joinPlaceParts', () => {
  it('deduplicates comma-separated segments, ignoring case', () => {
    expect(joinPlaceParts(['Chennai, Chennai, Tamil Nadu, Chennai, Tamil Nadu'])).toBe('Chennai, Tamil Nadu');
    expect(joinPlaceParts(['chennai', 'CHENNAI', 'Tamil Nadu'])).toBe('Chennai, Tamil Nadu');
  });

  it('drops Unknown and empty parts and title-cases lowercase names', () => {
    expect(joinPlaceParts(['Chennai', 'Unknown', null, ' ', 'Tamil Nadu'])).toBe('Chennai, Tamil Nadu');
    expect(joinPlaceParts(['karaikudi', 'Tamil Nadu'])).toBe('Karaikudi, Tamil Nadu');
    expect(joinPlaceParts(['OMR Road'])).toBe('OMR Road');
  });
});

describe('isPlaceholderValue', () => {
  it.each([['Unknown', true], [' unknown ', true], ['Not available', true], ['NA', true], ['-', true], ['', true], [null, true], ['Chennai', false]])(
    '%p -> %p',
    (value, expected) => expect(isPlaceholderValue(value)).toBe(expected),
  );
});

describe('portalHost', () => {
  it('returns the bare host of the bidding link', () => {
    expect(portalHost('https://www.baanknet.com/eauction/123?x=1')).toBe('baanknet.com');
    expect(portalHost('https://ibapi.in')).toBe('ibapi.in');
  });

  it('returns null without a usable link', () => {
    expect(portalHost(null)).toBeNull();
    expect(portalHost('not a url')).toBeNull();
  });
});

describe('mapListing links', () => {
  it('keeps http(s) links for the notice and the bid portal', () => {
    const l = mapListing({
      ...base,
      source_pdf_url: 'https://bank.example/notice.pdf',
      bidding_portal_url: 'http://www.baanknet.com/auction/1',
    } as unknown as ApiListing);
    expect(l.noticePdfUrl).toBe('https://bank.example/notice.pdf');
    expect(l.biddingPortalUrl).toBe('http://www.baanknet.com/auction/1');
  });

  it.each(['intent://scan/#Intent;scheme=x;end', 'javascript:alert(1)', 'file:///sdcard/x', 'baanknet.com', 'https://'])(
    'drops a link that is not a web address: %p',
    (url) => {
      const l = mapListing({ ...base, source_pdf_url: url, bidding_portal_url: url } as unknown as ApiListing);
      expect(l.noticePdfUrl).toBeNull();
      expect(l.biddingPortalUrl).toBeNull();
    },
  );
});

describe('mapListing map pin', () => {
  it('keeps a pin the API sends', () => {
    expect(mapListing({ ...base, latitude: 8.7139, longitude: 77.7567 } as ApiListing).coords)
      .toEqual({ latitude: 8.7139, longitude: 77.7567 });
  });
  it('has none without both numbers', () => {
    expect(mapListing(base).coords).toBeNull();
    expect(mapListing({ ...base, latitude: 8.7, longitude: null } as ApiListing).coords).toBeNull();
    expect(mapListing({ ...base, latitude: '8.7', longitude: '77.7' } as unknown as ApiListing).coords).toBeNull();
  });
});

describe('mapListing link checks', () => {
  it('drops a bid or notice link with a hidden user part', () => {
    const l = mapListing({
      ...base,
      bidding_portal_url: 'https://baanknet.com:x@evil.example/',
      source_pdf_url: 'https://bank.example@evil.example/notice.pdf',
    } as ApiListing);
    expect(l.biddingPortalUrl).toBeNull();
    expect(l.noticePdfUrl).toBeNull();
  });

  it('keeps an ordinary bid link, port included', () => {
    const l = mapListing({ ...base, bidding_portal_url: 'https://www.baanknet.com:443/eauction/1?a=b@c' } as ApiListing);
    expect(l.biddingPortalUrl).toBe('https://www.baanknet.com:443/eauction/1?a=b@c');
  });
});
