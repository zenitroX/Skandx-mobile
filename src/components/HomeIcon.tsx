// Home icon taken from the app's Android vector drawable (a 20 x 20 viewport). Drawn with Skia,
// which the app already uses, so it needs no extra native module. The path is scaled to `size`
// and tinted with `color`: filled for the active tab, a rounded outline of the same shape otherwise.
import { Canvas, Group, Path, Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';

const VIEWPORT = 20;
const HOME_PATH =
  'M3.48,14.92V8.4q0-0.56 0.23-1.05T4.42,6.5L8.58,3.38Q9.25,2.9 10,2.9t1.42,0.48L15.58,6.5q0.47,0.36 0.7,0.85T16.52,8.4v6.52q0,1.1-0.75,1.85t-1.85,0.75H12.9q-0.47,0-0.83-0.35t-0.35-0.83V12.41q0-0.47-0.35-0.83t-0.82-0.35H9.46q-0.47,0-0.83,0.35T8.28,12.41v3.94q0,0.48-0.35,0.83T7.1,17.52H6.08q-1.1,0-1.85-0.75T3.48,14.92Z';

interface HomeIconProps {
  size?: number;
  color: string;
  /** Filled (active tab) or outlined (inactive). */
  filled?: boolean;
}

/** The home icon in `color`, at `size` px square. */
export function HomeIcon({ size = 22, color, filled = true }: HomeIconProps) {
  // Parsed once per mount: the SVG path string never changes.
  const path = useMemo(() => Skia.Path.MakeFromSVGString(HOME_PATH), []);
  if (!path) return null;
  return (
    <Canvas style={{ width: size, height: size }}>
      <Group transform={[{ scale: size / VIEWPORT }]}>
        {/* strokeWidth is in viewport units: 1.5 of 20 is about 1.6 px at 22 px. */}
        <Path path={path} color={color} style={filled ? 'fill' : 'stroke'} strokeWidth={1.5} strokeJoin="round" />
      </Group>
    </Canvas>
  );
}
