// Skandaxis brand tokens, taken from DESIGN.md (section 2, light theme). They match the
// website (skandx-frontend): navy, amber, canvas and panel greys sampled to within a shade.
// Screens import from here and never hard-code hex values. Keep the existing
// names stable; add new tokens when a screen needs them.

export const colors = {
  // Brand
  primary: '#165A8C',        // brand navy: primary actions, links, focus
  primaryLight: '#EBF4FB',   // navy-soft: selected states, info tint
  accent: '#F0C811',          // brand amber: wordmark accent and attention CTAs
  wordmark: '#104770',       // the "skand" of the Home wordmark (light text in dark mode)
  brandDeep: '#104770',      // deep navy: the bottom nav bar and the advisory card
  onBrandDeep: '#FFFFFF',    // text on brandDeep; navy in both themes, so white in both
  navInactive: 'rgba(255,255,255,0.72)', // icons and labels of the tabs that are not open (on brandDeep)
  onAccent: '#1A263B',       // text on solid amber (the gold call / contact CTA)

  // Surfaces (page canvas -> card -> sunken panel)
  background: '#F7F8FA',     // page canvas
  surface: '#FFFFFF',        // cards, inputs' parent, popovers
  surfaceHover: '#EEF2F7',   // row and item hover, input fills
  surfaceSubtle: '#F3F5F9',  // card-subtle: sunken panels and stat tiles inside cards
  glass: 'rgba(255,255,255,0.72)', // frosted pills over photos, tint over a blur
  glassSolid: 'rgba(255,255,255,0.96)', // glass where there is no blur behind it (Android)
  rippleOnDark: 'rgba(255,255,255,0.18)', // white at 18%: Android press ripple on the nav bar
  neutralSoft: '#F1F5F9',    // neutral pills and tiles ("Auction closed", type badge)
  neutralText: '#334155',    // text on neutralSoft
  sand: '#EDEAE4',           // warm tile (website "Portal Bidding" tile)
  sandStrong: '#E8E2DB',     // warm pill ("SARFAESI & DRT")
  heart: '#EF4444',          // the solid, saved heart

  // Borders are intentionally invisible: separation is by surface and shadow.
  border: 'transparent',

  // Text
  textPrimary: '#1A263B',
  textSecondary: '#334155',  // muted-foreground: >= 4.5:1 on every surface
  textTertiary: '#475569',   // labels on white only
  textDisabled: '#94A3B8',
  onPrimary: '#FFFFFF',      // text on navy
  onPrimaryLine: 'rgba(255,255,255,0.35)', // outline button on navy ("WhatsApp us")
  online: '#4ADE80',         // "Advisory desk online" dot on navy

  // Status
  success: '#0D6E48',        // verified / live
  successSoft: '#ECFDF5',
  successText: '#166534',    // green text on successSoft ("Verified", "Advisory online")
  warning: '#8A5103',        // pending / attention (solid)
  warningText: '#7C4A03',    // amber-brown text on amber-soft
  warningSoft: '#FFF4E2',
  error: '#B91C1C',          // destructive
  errorSoft: '#FEF2F2',
  errorText: '#991B1B',      // red text on errorSoft ("Today")
  info: '#165A8C',

  // Type buckets (muted, so they read as one system)
  residential: '#0D6E48',
  commercial: '#165A8C',
  land: '#547792',
  industrial: '#334155',

  // Shadow tint (navy-tinted, per DESIGN.md section 4)
  shadow: '#1A263B',
} as const;
