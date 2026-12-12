// Theme-aware building blocks. Their colours are interpolated on the UI thread from the theme's
// `progress` value, so when the crossfade flag is on every surface built from them changes in
// the same 300 ms frame window (no part is left on the old colour).
import { useMemo } from 'react';
import Animated, { interpolateColor, useAnimatedStyle, type AnimatedProps } from 'react-native-reanimated';
import type { TextProps, ViewProps } from 'react-native';

import { useTheme } from './ThemeProvider';
import { palettes, type ColorToken, type ThemeColors } from './tokens';

type ColorProp = 'backgroundColor' | 'color' | 'borderColor' | 'shadowColor';
export type ThemeColorMap = Partial<Record<ColorProp, ColorToken>>;

/**
 * Animated style that maps style props to theme tokens, e.g. { backgroundColor: 'surface' }.
 * Runs as a worklet; pass a stable (module-level or memoised) map.
 */
export function useThemeColorStyle(map: ThemeColorMap) {
  const { progress } = useTheme();
  // Resolve both ends once on the JS thread; the worklet only interpolates numbers and strings.
  const pairs = useMemo(
    () =>
      (Object.keys(map) as ColorProp[]).map((prop) => {
        const token = map[prop]!;
        return [prop, palettes.light[token], palettes.dark[token]] as const;
      }),
    [map],
  );
  return useAnimatedStyle(() => {
    const style: Record<string, string> = {};
    for (const [prop, light, dark] of pairs) {
      style[prop] = interpolateColor(progress.value, [0, 1], [light, dark]);
    }
    return style;
  });
}

/** Memoises a StyleSheet built from the current theme colours. */
export function useThemedStyles<T>(factory: (c: ThemeColors) => T): T {
  const { colors } = useTheme();
  return useMemo(() => factory(colors), [factory, colors]);
}

const BG_MAPS: Partial<Record<ColorToken, ThemeColorMap>> = {};
const TEXT_MAPS: Partial<Record<ColorToken, ThemeColorMap>> = {};
const bgMap = (t: ColorToken) => (BG_MAPS[t] ??= { backgroundColor: t });
const textMap = (t: ColorToken) => (TEXT_MAPS[t] ??= { color: t });

export interface ThemedViewProps extends AnimatedProps<ViewProps> {
  /** Background token. Defaults to the page canvas. */
  bg?: ColorToken;
}

/** A View whose background follows the theme (and crossfades with it). */
export function ThemedView({ bg = 'background', style, ...rest }: ThemedViewProps) {
  const themed = useThemeColorStyle(bgMap(bg));
  return <Animated.View {...rest} style={[style, themed]} />;
}

export interface ThemedTextProps extends AnimatedProps<TextProps> {
  /** Text colour token. Defaults to primary text. */
  tone?: ColorToken;
}

/** A Text whose colour follows the theme (and crossfades with it). */
export function ThemedText({ tone = 'text', style, ...rest }: ThemedTextProps) {
  const themed = useThemeColorStyle(textMap(tone));
  return <Animated.Text {...rest} style={[style, themed]} />;
}
