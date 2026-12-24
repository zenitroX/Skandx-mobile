// Semantic colour tokens for the light and dark themes.
// Light values come from DESIGN.md 2.1-2.3, dark values from DESIGN.md 2.4 (deep navy, not black).
// Screens read colours only through useTheme(); never hard-code a hex value in a screen.

export type ThemeName = 'light' | 'dark';

export interface ThemeColors {
  /** Page canvas. */
  background: string;
  /** Cards, sheets, inputs' parent. */
  surface: string;
  /** Sunken panels, input fills, chips. */
  surfaceSunken: string;
  /** Frosted floating controls (tab bar, header) drawn over content. */
  glass: string;
  /** Hairline dividers, e.g. under the solid detail header. */
  border: string;
  /** Primary text. */
  text: string;
  /** Secondary text (>= 4.5:1 on every surface). */
  textMuted: string;
  /** Tertiary labels and placeholders. */
  textFaint: string;
  /** Icons: pure black, or white on dark. */
  icon: string;
  /** The single UI accent: actions, active tab, focus. */
  accent: string;
  /** Tint behind selected items. */
  accentSoft: string;
  /** Text and icons drawn on a solid accent fill. */
  onAccent: string;
  /** Brand amber. Only for the X of the wordmark, never for UI chrome. */
  brandAmber: string;
  /** Navy-tinted shadow colour. */
  shadow: string;
  /** Dim layer behind sheets. */
  scrim: string;
  danger: string;
  dangerSoft: string;
  success: string;
  warningText: string;
  warningSoft: string;
  /** Skeleton base and its moving highlight. */
  skeleton: string;
  skeletonHighlight: string;
}

/** Brand primary from the website (colors.css --primary). */
export const BRAND_PRIMARY = '#165A8C';
/** Brand amber from the website (colors.css --brand-amber). */
export const BRAND_AMBER = '#F0C811';
/**
 * The intro and the native splash share this background so the hand-off is seamless.
 * It is the dark theme's canvas; app.config.ts repeats the literal for the splash plugin.
 */
export const INTRO_BACKGROUND = '#0B111E';

export const palettes: Record<ThemeName, ThemeColors> = {
  light: {
    background: '#F7F8FA',
    surface: '#FFFFFF',
    surfaceSunken: '#EEF2F7',
    glass: 'rgba(255,255,255,0.72)',
    border: '#E2E8F0',
    text: '#1A263B',
    textMuted: '#334155',
    textFaint: '#475569',
    icon: '#000000',
    accent: BRAND_PRIMARY,
    accentSoft: '#EBF4FB',
    onAccent: '#FFFFFF',
    brandAmber: BRAND_AMBER,
    shadow: '#1A263B',
    scrim: 'rgba(26,38,59,0.52)',
    danger: '#B91C1C',
    dangerSoft: '#FEF2F2',
    success: '#0D6E48',
    warningText: '#7C4A03',
    warningSoft: '#FFF4E2',
    skeleton: '#E9EEF4',
    skeletonHighlight: '#F7F9FC',
  },
  dark: {
    // Neutral dark grey; cards and panels sit a step lighter so they read as raised.
    background: '#1F1F1F',
    surface: '#2A2A2A',
    surfaceSunken: '#262626',
    glass: 'rgba(31,31,31,0.72)',
    border: '#383838',
    text: '#F1F5F9',
    textMuted: '#CBD5E1',
    textFaint: '#AEBACB',
    icon: '#FFFFFF',
    // The brand navy is lightened on dark so it keeps contrast (DESIGN.md 2.4).
    accent: '#5DB2EE',
    accentSoft: '#16304A',
    onAccent: INTRO_BACKGROUND,
    brandAmber: BRAND_AMBER,
    shadow: '#000000',
    scrim: 'rgba(0,0,0,0.6)',
    danger: '#F87171',
    dangerSoft: '#2A1517',
    success: '#6EE7B7',
    warningText: '#FAB95B',
    warningSoft: '#2A2112',
    skeleton: '#2A2A2A',
    skeletonHighlight: '#383838',
  },
};

export type ColorToken = keyof ThemeColors;
