import { DEFAULT_SITE_SETTINGS, mergeSiteSettings, portalList, telHref, whatsappHref } from './siteSettings';

describe('mergeSiteSettings', () => {
  it('returns the defaults when there are no rows', () => {
    expect(mergeSiteSettings(null)).toEqual(DEFAULT_SITE_SETTINGS);
    expect(mergeSiteSettings([])).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it('overrides contact fields one by one and keeps the rest', () => {
    const s = mergeSiteSettings([{ key: 'contact', value: { hotline_tel: '1800111222', support_email: '' } }]);
    expect(s.contact.hotline_tel).toBe('1800111222');
    expect(s.contact.support_email).toBe(DEFAULT_SITE_SETTINGS.contact.support_email);
    expect(s.contact.whatsapp_number).toBe(DEFAULT_SITE_SETTINGS.contact.whatsapp_number);
  });

  it('ignores unknown keys and values of the wrong shape', () => {
    const s = mergeSiteSettings([
      { key: 'contact', value: 'oops' },
      { key: 'bidding_portals', value: [] },
      { key: 'something_else', value: { a: 1 } },
      null,
    ]);
    expect(s).toEqual(DEFAULT_SITE_SETTINGS);
  });

  it('replaces the portal list when the row has names', () => {
    expect(portalList(mergeSiteSettings([{ key: 'bidding_portals', value: ['IBAPI', ' '] }]))).toBe('IBAPI');
  });

  it('takes the labels of the asset types and budgets the website sets', () => {
    const merged = mergeSiteSettings([
      { key: 'budget_ranges', value: [{ id: 'a', label: 'Under ₹50 L' }, { id: 'b' }, 'junk'] },
      { key: 'asset_groups', value: [] },
    ]);
    expect(merged.budget_ranges).toEqual(['Under ₹50 L']);
    expect(merged.asset_groups).toEqual(DEFAULT_SITE_SETTINGS.asset_groups);
  });

  it('does not let a merge change the defaults', () => {
    mergeSiteSettings([{ key: 'contact', value: { hotline_tel: '999' } }]);
    expect(DEFAULT_SITE_SETTINGS.contact.hotline_tel).toBe('');
  });

  it('has no phone number of its own: both come from Supabase', () => {
    const { contact } = mergeSiteSettings([]);
    expect(telHref(contact)).toBeNull();
    expect(whatsappHref(contact)).toBeNull();
  });
});

describe('contact links', () => {
  it('builds a tel: link from the digits only', () => {
    expect(telHref({ hotline_tel: '1800-202 7526' })).toBe('tel:18002027526');
    expect(telHref({ hotline_tel: '' })).toBeNull();
  });

  it('builds a WhatsApp link with the greeting encoded', () => {
    expect(whatsappHref({ whatsapp_number: '+91 91760 11223', whatsapp_message: 'Hi & hello' })).toBe(
      'https://api.whatsapp.com/send?phone=919176011223&text=Hi%20%26%20hello',
    );
    expect(whatsappHref({ whatsapp_number: '', whatsapp_message: 'x' })).toBeNull();
  });
});
