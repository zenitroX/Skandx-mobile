// Ionicons drawn a little bolder. The icon font has one fixed line weight and the icon set forces
// fontWeight 'normal', so the glyph is drawn four times, each nudged a fraction of a point
// diagonally. The copies overlap into lines about 30% thicker while the shape stays the same.
import { Ionicons as BaseIonicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { StyleSheet, View } from 'react-native';

type Props = ComponentProps<typeof BaseIonicons>;

const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;

export function Ionicons({ size = 12, style, ...rest }: Props) {
  // Outline strokes are 1/16 of the icon size; moving each copy 1% each way adds about 2% of the size.
  const nudge = size * 0.01;
  return (
    <View style={style}>
      {CORNERS.map(([x, y], i) => (
        <BaseIonicons
          key={i}
          {...rest}
          size={size}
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
