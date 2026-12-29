// Business data shared with the website: advisory desk contact details and bidding portals.
// The source of truth is the Supabase `site_settings` table (rows of { key, value }), the same
// one the website reads. DEFAULT_SITE_SETTINGS mirrors the website's built-in defaults and is
// used until Supabase answers, or if it can't be reached. Phone numbers are the exception: none
// is built into the app, so the Call and WhatsApp buttons show only what Supabase holds.

export interface ContactSettings {
  hotline_display: string;
  hotline_tel: string;
  whatsapp_number: string;
  whatsapp_message: string;
  support_email: string;
  office_address: string;
}

export interface SiteSettings {
  contact: ContactSettings;
  bidding_portals: string[];
  /** Labels only: a buyer's preferred asset type and budget are saved as these texts. */
  asset_groups: string[];
  budget_ranges: string[];
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  contact: {
    hotline_display: '',
    hotline_tel: '',
    whatsapp_number: '',
    whatsapp_message: 'Hello Skandaxis Advisory Desk, I would like assistance with an auction listing.',
    support_email: 'support@skandaxis.com',
    office_address: '7th Floor, Tidel Park, Rajiv Gandhi Salai, Taramani, Chennai – 600113, Tamil Nadu',
  },
  bidding_portals: ['e-Bikray', 'IBAPI', 'MSTC', 'C1 India'],
  asset_groups: ['Residential', 'Commercial', 'Land / Plots', 'Industrial'],
  budget_ranges: ['Under ₹10 L', '₹10 L – ₹25 L', '₹25 L – ₹50 L', '₹50 L – ₹1 Cr', '₹1 Cr – ₹3 Cr', 'Above ₹3 Cr'],
};

const isPlainObject = (v: unknown): v is Record<string, unknown> =>
  v != null && typeof v === 'object' && !Array.isArray(v);

/**
 * Merge `site_settings` rows over the defaults. Unknown keys and values of the wrong shape are
 * ignored, so a bad edit in Supabase can't break a screen.
 */
export function mergeSiteSettings(rows: unknown): SiteSettings {
  const out: SiteSettings = {
    contact: { ...DEFAULT_SITE_SETTINGS.contact },
    bidding_portals: [...DEFAULT_SITE_SETTINGS.bidding_portals],
    asset_groups: [...DEFAULT_SITE_SETTINGS.asset_groups],
    budget_ranges: [...DEFAULT_SITE_SETTINGS.budget_ranges],
  };
  if (!Array.isArray(rows)) return out;
  for (const row of rows) {
    if (!isPlainObject(row)) continue;
    const { key, value } = row;
    if (key === 'contact' && isPlainObject(value)) {
      for (const field of Object.keys(out.contact) as (keyof ContactSettings)[]) {
        const v = value[field];
        if (typeof v === 'string' && v.trim()) out.contact[field] = v;
      }
    } else if (key === 'bidding_portals' && Array.isArray(value)) {
      const portals = value.filter((p): p is string => typeof p === 'string' && !!p.trim());
      if (portals.length) out.bidding_portals = portals;
    } else if ((key === 'asset_groups' || key === 'budget_ranges') && Array.isArray(value)) {
      const labels = value
        .map((v) => (isPlainObject(v) && typeof v.label === 'string' ? v.label.trim() : ''))
        .filter(Boolean);
      if (labels.length) out[key] = labels;
    }
  }
  return out;
}

/** A `tel:` link for the hotline, or null when no number is set. */
export function telHref(contact: Pick<ContactSettings, 'hotline_tel'>): string | null {
  const digits = String(contact.hotline_tel ?? '').replace(/[^\d+]/g, '');
  return digits ? `tel:${digits}` : null;
}

/** WhatsApp chat link with the desk's greeting filled in, or null when no number is set. */
export function whatsappHref(contact: Pick<ContactSettings, 'whatsapp_number' | 'whatsapp_message'>): string | null {
  const number = String(contact.whatsapp_number ?? '').replace(/\D/g, '');
  if (!number) return null;
  const text = contact.whatsapp_message ?? '';
  return `https://api.whatsapp.com/send?phone=${number}${text ? `&text=${encodeURIComponent(text)}` : ''}`;
}

/** "e-Bikray, IBAPI, MSTC, C1 India" for statutory and marketing copy. */
export const portalList = (settings: SiteSettings) => settings.bidding_portals.join(', ');
