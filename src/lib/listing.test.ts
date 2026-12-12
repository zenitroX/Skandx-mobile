import { mapListing, typeBucketFor } from './listing';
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

  it('never substitutes stock photos: only http(s) URLs survive', () => {
    const l = mapListing({
      ...base,
      images: [{ url: 'https://cdn.example/a.jpg' }, 'javascript:alert(1)', 'ftp://x/y.png', 'https://cdn.example/a.jpg'],
    } as unknown as ApiListing);
    expect(l.images).toEqual(['https://cdn.example/a.jpg']);
    expect(l.hasRealImages).toBe(true);
  });

  it('reports no images when none are real', () => {
    const l = mapListing({ ...base, images: '[]' } as unknown as ApiListing);
    expect(l.images).toEqual([]);
    expect(l.hasRealImages).toBe(false);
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

  it('drops repeated and placeholder place names from the location line', () => {
    const l = mapListing({
      ...base,
      village_or_locality: 'No.74 Thuvarasi Village, Chennai, Tamil Nadu',
      taluk: 'Unknown',
      district: 'chennai',
      state: 'Tamil Nadu',
    } as unknown as ApiListing);
    expect(l.locationLine).toBe('No.74 Thuvarasi Village, Chennai, Tamil Nadu');
  });

  it('marks published listings as verified', () => {
    const published = mapListing({ ...base, publication_status: 'PUBLISHED' } as unknown as ApiListing);
    const pending = mapListing({ ...base, publication_status: null, review_status: 'PENDING' } as unknown as ApiListing);
    const reviewedOnly = mapListing({ ...base, publication_status: null, review_status: 'PUBLISHED' } as unknown as ApiListing);
    expect(published.verified).toBe(true);
    expect(pending.verified).toBe(false);
    expect(reviewedOnly.verified).toBe(true);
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
