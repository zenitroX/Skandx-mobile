// A thin light line with a soft glow that sweeps across its container, drawn with Skia.
// Driven by a 0..1 shared value, so the parent decides timing and the line stays on the UI thread.
import { Canvas, Group, LinearGradient, Rect, vec } from '@shopify/react-native-skia';
import { StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import { useDerivedValue, useSharedValue, type SharedValue } from 'react-native-reanimated';

export interface ScanLineProps {
  /** 0 = start edge, 1 = end edge. */
  progress: SharedValue<number>;
  /** 'down' sweeps top to bottom; 'right' sweeps left to right. */
  direction?: 'down' | 'right';
  color: string;
  /** Thickness of the bright core, in points. */
  thickness?: number;
  /** Size of the soft glow on each side of the core. */
  glow?: number;
  /** Overall opacity, e.g. to fade the line out at the end. */
  opacity?: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
}

export function ScanLine({
  progress,
  direction = 'down',
  color,
  thickness = 1.5,
  glow = 18,
  opacity,
  style,
}: ScanLineProps) {
  const size = useSharedValue({ width: 0, height: 0 });
  const down = direction === 'down';
  const fallbackOpacity = useSharedValue(1);
  const alpha = opacity ?? fallbackOpacity;

  const transform = useDerivedValue(() => {
    const travel = down ? size.value.height : size.value.width;
    const at = progress.value * travel;
    return down ? [{ translateY: at }] : [{ translateX: at }];
  });
  const length = useDerivedValue(() => (down ? size.value.width : size.value.height));
  const groupOpacity = useDerivedValue(() => alpha.value);

  const glowRect = useDerivedValue(() =>
    down
      ? { x: 0, y: -glow, width: length.value, height: glow * 2 }
      : { x: -glow, y: 0, width: glow * 2, height: length.value },
  );
  const coreRect = useDerivedValue(() =>
    down
      ? { x: 0, y: -thickness / 2, width: length.value, height: thickness }
      : { x: -thickness / 2, y: 0, width: thickness, height: length.value },
  );

  return (
    <Canvas style={[StyleSheet.absoluteFill, style]} onSize={size} pointerEvents="none">
      <Group transform={transform} opacity={groupOpacity}>
        <Rect rect={glowRect}>
          <LinearGradient
            start={down ? vec(0, -glow) : vec(-glow, 0)}
            end={down ? vec(0, glow) : vec(glow, 0)}
            colors={[`${color}00`, `${color}55`, `${color}00`]}
          />
        </Rect>
        <Rect rect={coreRect} color={color} />
      </Group>
    </Canvas>
  );
}
