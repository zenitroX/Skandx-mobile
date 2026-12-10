import { locationFailureMessage, PLACE_MAX, placeFromAddress } from './place';

describe('placeFromAddress', () => {
  it('prefers the city', () => {
    expect(placeFromAddress({ city: 'Chennai', subregion: 'Chennai District', district: 'Anna Nagar', region: 'Tamil Nadu' })).toBe('Chennai');
  });

  it('falls back to subregion, then district, then region', () => {
    expect(placeFromAddress({ city: null, subregion: 'Madurai', district: 'Anna Nagar', region: 'Tamil Nadu' })).toBe('Madurai');
    expect(placeFromAddress({ city: ' ', subregion: null, district: 'Anna Nagar', region: 'Tamil Nadu' })).toBe('Anna Nagar');
    expect(placeFromAddress({ city: null, subregion: null, district: null, region: 'Tamil Nadu' })).toBe('Tamil Nadu');
  });

  it('trims and caps the length', () => {
    expect(placeFromAddress({ city: '  Coimbatore  ' })).toBe('Coimbatore');
    expect(placeFromAddress({ city: 'x'.repeat(PLACE_MAX + 10) })).toHaveLength(PLACE_MAX);
  });

  it('returns null when nothing usable is present', () => {
    expect(placeFromAddress(undefined)).toBeNull();
    expect(placeFromAddress(null)).toBeNull();
    expect(placeFromAddress({ city: null, subregion: '', district: '  ', region: null })).toBeNull();
  });
});

describe('locationFailureMessage', () => {
  it('points blocked permission to Settings', () => {
    expect(locationFailureMessage('blocked')).toMatch(/Settings/);
  });

  it('always offers typing the city as a fallback', () => {
    for (const f of ['unsupported', 'services-off', 'denied', 'blocked', 'no-place', 'error'] as const) {
      expect(locationFailureMessage(f)).toMatch(/type/i);
    }
  });
});
