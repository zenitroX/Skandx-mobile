// Bridge for screens written against the old light-only `colors` object (src/lib/colors.ts).
// It maps the old names onto the current theme, so such a screen follows light/dark by building
// its StyleSheet from useLegacyStyles(makeStyles) instead of a module-level `colors` import.
import { useMemo } from 'react';

import { colors as lightColors } from '@/lib/colors';
import { useTheme } from './ThemeProvider';
import type { ThemeColors } from './tokens';

export type LegacyColors = { [K in keyof typeof lightColors]: string };

export function toLegacyColors(c: ThemeColors, dark: boolean): LegacyColors {
  return {
    // Tokens the bridge does not map (newer ones such as onAccent or brandDeep) keep the light value.
    ...lightColors,
    primary: c.accent,
    primaryLight: c.accentSoft,
    accent: c.brandAmber,
    background: c.background,
    surface: c.surface,
    surfaceHover: c.surfaceSunken,
    border: 'transparent',
    textPrimary: c.text,
    textSecondary: c.textMuted,
    textTertiary: c.textFaint,
    textDisabled: c.textFaint,
    onPrimary: c.onAccent,
    success: c.success,
    warning: c.warningText,
    warningText: c.warningText,
    warningSoft: c.warningSoft,
    error: c.danger,
    errorSoft: c.dangerSoft,
    info: c.accent,
    residential: dark ? '#34D399' : '#0D6E48',
    commercial: c.accent,
    land: dark ? '#8FB3CC' : '#547792',
    industrial: dark ? '#94A3B8' : '#334155',
    shadow: c.shadow,
    // Light tints and dark text that would glare or vanish on a dark surface; light mode keeps
    // the light values above.
    ...(dark
      ? {
          surfaceSubtle: c.surfaceSunken,
          neutralSoft: c.surfaceSunken,
          neutralText: c.textMuted,
          successSoft: c.surfaceSunken,
          successText: c.success,
          errorText: c.danger,
          wordmark: c.text,
        }
      : {}),
  };
}

export function useLegacyColors(): LegacyColors {
  const { colors, name } = useTheme();
  return useMemo(() => toLegacyColors(colors, name === 'dark'), [colors, name]);
}

/** Memoised StyleSheet built from the legacy colour names, following the theme. */
export function useLegacyStyles<T>(factory: (c: LegacyColors) => T): T {
  const legacy = useLegacyColors();
  return useMemo(() => factory(legacy), [factory, legacy]);
}
