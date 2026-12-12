import { activeFilterChips, filtersFromRoute } from './searchFilters';

describe('activeFilterChips', () => {
  it('has no chips for the default filters', () => {
    expect(activeFilterChips(filtersFromRoute())).toEqual([]);
  });

  it('makes one chip per filter, and removing one leaves the rest', () => {
    const f = { ...filtersFromRoute('Chennai', 'land'), budget: 2 };
    const chips = activeFilterChips(f);
    expect(chips.map((c) => c.label)).toEqual(['Chennai', 'Land / Plots', '₹10 L – ₹25 L']);

    const withoutDistrict = chips[0].remove;
    expect(withoutDistrict.districts).toEqual([]);
    expect(withoutDistrict.types).toEqual(['land']);
    expect(withoutDistrict.budget).toBe(2);
  });

  it('clears only the budget preset when its chip is removed', () => {
    const chips = activeFilterChips({ ...filtersFromRoute('Madurai'), budget: 3 });
    const budget = chips.find((c) => c.key === 'budget');
    expect(budget?.remove.budget).toBe(0);
    expect(budget?.remove.districts).toEqual(['Madurai']);
  });

  it('labels a slider maximum in rupees and clears it on removal', () => {
    const chips = activeFilterChips({ ...filtersFromRoute(), maxPrice: 500_000 });
    expect(chips).toHaveLength(1);
    expect(chips[0].label).toMatch(/^Up to /);
    expect(chips[0].remove.maxPrice).toBeUndefined();
  });
});
