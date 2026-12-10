import { activeCount, filtersFromRoute, toAuctionFilters } from './searchFilters';

describe('search filters', () => {
  it('starts from a route shortcut', () => {
    expect(filtersFromRoute('Chennai', 'land')).toEqual({ districts: ['Chennai'], types: ['land'], banks: [], budget: 0 });
  });

  it('leaves empty choices out of the API query', () => {
    expect(toAuctionFilters('  ', filtersFromRoute())).toEqual({
      q: undefined,
      district: undefined,
      type: undefined,
      bank: undefined,
      min_price: undefined,
      max_price: undefined,
    });
  });

  it('lets the slider maximum override the preset maximum', () => {
    const f = { ...filtersFromRoute(), budget: 2, maxPrice: 1_800_000 };
    const api = toAuctionFilters('flat', f);
    expect(api.q).toBe('flat');
    expect(api.min_price).toBe(1_000_000);
    expect(api.max_price).toBe(1_800_000);
  });

  it('counts the slider as one active filter', () => {
    expect(activeCount({ ...filtersFromRoute('A'), maxPrice: 500_000 })).toBe(2);
  });
});
