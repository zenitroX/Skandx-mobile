// SKANDX brand tokens, taken from DESIGN.md (section 2, light theme).
// Screens import from here and never hard-code hex values. Keep the existing
// names stable; add new tokens when a screen needs them.

export const colors = {
  // Brand
  primary: '#165A8C',        // brand navy: primary actions, links, focus
  primaryLight: '#EBF4FB',   // navy-soft: selected states, info tint
  accent: '#F0C811',          // brand amber: wordmark accent and attention CTAs

  // Surfaces (page canvas -> card -> sunken panel)
  background: '#F7F8FA',     // page canvas
  surface: '#FFFFFF',        // cards, inputs' parent, popovers
  surfaceHover: '#EEF2F7',   // row and item hover, input fills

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
  warning: '#8A5103',        // pending / attention (solid)
  warningText: '#7C4A03',    // amber-brown text on amber-soft
  warningSoft: '#FFF4E2',
  error: '#B91C1C',          // destructive
  errorSoft: '#FEF2F2',
  info: '#165A8C',

  // Type buckets (muted, so they read as one system)
  residential: '#0D6E48',
  commercial: '#165A8C',
  land: '#547792',
  industrial: '#334155',

  // Shadow tint (navy-tinted, per DESIGN.md section 4)
  shadow: '#1A263B',
} as const;
