// SKANDX brand tokens, taken from DESIGN.md (section 2, light theme).
// Screens import from here and never hard-code hex values. Keep the existing
// names stable; add new tokens rather than renaming.

export const colors = {
  // Brand
  primary: '#165A8C',        // brand navy: primary actions, links, focus
  primaryDark: '#104770',    // pressed / hover
  primaryLight: '#EBF4FB',   // navy-soft: selected states, info tint
  dusty: '#547792',          // secondary brand accent, review states
  dustySoft: '#EEF4F8',

  // Amber is rare: attention CTAs and the wordmark accent.
  accent: '#F0C811',         // solid amber CTA fill
  onAccent: '#1A263B',       // text on solid amber
  amberSoft: '#FFF4E2',

  // Surfaces (page canvas -> card -> sunken panel)
  background: '#F7F8FA',     // page canvas
  surface: '#FFFFFF',        // cards, inputs' parent, popovers
  surfaceSubtle: '#F3F5F9',  // grouped form areas, sunken panels
  surfaceHover: '#EEF2F7',   // row and item hover, secondary fills
  muted: '#F1F4F9',          // neutral badges, muted fills

  // Borders are intentionally invisible: separation is by surface and shadow.
  border: 'transparent',

  // Text
  textPrimary: '#1A263B',
  textSecondary: '#52627A',  // muted-foreground: >= 4.5:1 on every surface
  textTertiary: '#64748B',   // labels on white only
  textDisabled: '#94A3B8',
  onPrimary: '#FFFFFF',      // text on navy

  // Status
  success: '#0D6E48',        // verified / live
  successSoft: '#ECFDF5',
  warning: '#8A5103',        // pending / attention (solid)
  warningText: '#7C4A03',    // amber-brown text on amber-soft
  warningSoft: '#FFF4E2',
  error: '#B91C1C',          // destructive
  errorSoft: '#FEF2F2',
  info: '#165A8C',
  infoSoft: '#EBF4FB',
  neutral: '#334155',        // closed / neutral text
  neutralSoft: '#F1F4F9',

  // Type buckets (muted, so they read as one system)
  residential: '#0D6E48',
  commercial: '#165A8C',
  land: '#547792',
  industrial: '#334155',

  // Stale-data hint uses the pending tokens.
  stale: '#8A5103',

  // Shadow tint (navy-tinted, per DESIGN.md section 4)
  shadow: '#1A263B',
} as const;

export type Color = keyof typeof colors;
