// Every icon in the app is drawn heavy, in ink (pure black; white in dark mode), except the solid
// "saved" heart (red), location icons (brand blue) and calendar icons (brand amber). An icon on a
// dark or coloured fill, where that would vanish, passes `keepColor` to use its own `color`.
//
// The icon font has one fixed line weight and the icon set forces fontWeight 'normal', so the
// glyph is drawn four times, each nudged a fraction of a point diagonally. The copies overlap
// into thicker lines while the shape stays the same: about 50% thicker by default (much more
// fills in calendar dates and building windows), and about 30% with `thick={false}`, the tab
// bar's weight. `plain` draws it once, at the font's own weight.
import { Ionicons as BaseIonicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

import { colors } from '@/lib/colors';
import { useIconColors } from '@/theme/ThemeProvider';

type Props = ComponentProps<typeof BaseIonicons> & { thick?: boolean; plain?: boolean; keepColor?: boolean };

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

export function Ionicons({ name, size = 12, style, thick = true, plain, keepColor, color, ...rest }: Props) {
  const theme = useIconColors();
  const own = name === 'heart' ? colors.heart
    : /^(location|locate)/.test(name) ? theme.accent
    : /^calendar/.test(name) ? theme.brandAmber
    : theme.icon;
  // Outline strokes are 1/16 of the icon size; moving each copy 1% each way adds about 2% of the size.
  // Illustration-sized icons are heavy enough already, and the offset turns their small squares into clovers.
  const nudge = plain || size > 48 ? 0 : size * (thick ? 0.016 : 0.01);
  return (
    <View style={style}>
      {CORNERS.slice(0, plain ? 1 : 4).map(([x, y], i) => (
        <BaseIonicons
          key={i}
          {...rest}
          name={name}
          size={size}
          color={keepColor ? color : own}
          // Only the first copy takes part in layout and accessibility; the rest sit on top of it.
          style={[i > 0 && styles.copy, { transform: [{ translateX: x * nudge }, { translateY: y * nudge }] }]}
          importantForAccessibility={i > 0 ? 'no-hide-descendants' : undefined}
          accessibilityElementsHidden={i > 0}
        />
      ))}
    </View>
  );
}

// Keeps `keyof typeof Ionicons.glyphMap` working for icon-name types.
Ionicons.glyphMap = BaseIonicons.glyphMap;

const styles = StyleSheet.create({
  copy: { position: 'absolute', top: 0, left: 0 },
});
