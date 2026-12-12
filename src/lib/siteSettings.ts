// Business data shared with the website: advisory desk contact details and bidding portals.
// The source of truth is the Supabase `site_settings` table (rows of { key, value }), the same
// one the website reads. DEFAULT_SITE_SETTINGS mirrors the website's built-in defaults and is
// used until Supabase answers, or if it can't be reached.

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
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  contact: {
    hotline_display: '1800 - 202 - SKANDX',
    hotline_tel: '18002027526',
    whatsapp_number: '919176011223',
    whatsapp_message: 'Hello SKANDX Advisory Desk, I would like assistance with an auction listing.',
    support_email: 'auctions@skandx.in',
    office_address: '7th Floor, Tidel Park, Rajiv Gandhi Salai, Taramani, Chennai – 600113, Tamil Nadu',
  },
  bidding_portals: ['e-Bikray', 'IBAPI', 'MSTC', 'C1 India'],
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
    }
  }
  return out;
}

/** "tel:18002027526", or null when no number is set. */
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
