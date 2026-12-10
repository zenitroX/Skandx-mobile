// Theme entry point: tokens, provider and theme-aware primitives.
export * from './tokens';
export { ThemeProvider, useTheme, THEME_CROSSFADE_MS, type ThemePreference } from './ThemeProvider';
export {
  ThemedText, ThemedView, useThemeColorStyle, useThemedStyles,
  type ThemeColorMap, type ThemedTextProps, type ThemedViewProps,
} from './animated';
