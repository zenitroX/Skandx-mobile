/* eslint-disable react/no-unknown-property -- R3F elements take three.js object props (intensity, geometry, …). */
// The intro's 3D "X": two crossed, elongated boxes with a glass body and wireframe edges in the
// accent colour, spinning slowly. With `settle` it eases to face the viewer, so the parent can
// swap it for the flat wordmark X. Holds the single GL slot and frees the context on unmount.
import { Canvas, useFrame } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import * as THREE from 'three';

import { useGLSlot } from '@/lib/glSlot';

export interface IntroX3DProps {
  /** Width and height of the square canvas, in points. */
  size: number;
  /** Stroke and glass colour (the accent on dark). */
  color: string;
  /** Clear colour; matches the intro background so the canvas edge never shows. */
  background: string;
  /** When true, stop spinning and ease to face front. */
  settle: boolean;
  /** Radians per second while spinning. */
  spinSpeed?: number;
  style?: StyleProp<ViewStyle>;
}

const BAR_W = 0.26;
const BAR_H = 1.7;

export function IntroX3D({ size, color, background, settle, spinSpeed = 1.4, style }: IntroX3DProps) {
  const hasSlot = useGLSlot('intro-x');
  const renderer = useRef<THREE.WebGLRenderer | null>(null);

  // R3F disposes the renderer when the canvas unmounts; dispose again explicitly so the
  // GL resources are freed even if that path changes.
  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current = null;
    },
    [],
  );

  if (!hasSlot) return <View style={[{ width: size, height: size }, style]} />;

  return (
    <View style={[{ width: size, height: size }, style]} pointerEvents="none">
      <Canvas
        style={{ flex: 1 }}
        camera={{ position: [0, 0, 4], fov: 35 }}
        onCreated={({ gl }) => {
          renderer.current = gl;
          gl.setClearColor(background, 1);
        }}
      >
        <ambientLight intensity={0.6} />
        <directionalLight position={[2, 3, 4]} intensity={1.2} />
        <XShape color={color} settle={settle} spinSpeed={spinSpeed} />
      </Canvas>
    </View>
  );
}

function XShape({ color, settle, spinSpeed }: { color: string; settle: boolean; spinSpeed: number }) {
  const group = useRef<THREE.Group>(null);
  const t = useRef(0);
  const box = useMemo(() => new THREE.BoxGeometry(BAR_W, BAR_H, BAR_W), []);
  const edges = useMemo(() => new THREE.EdgesGeometry(box), [box]);

  useEffect(
    () => () => {
      edges.dispose();
      box.dispose();
    },
    [box, edges],
  );

  useFrame((_, dt) => {
    const g = group.current;
    if (!g) return;
    t.current += dt;
    if (settle) {
      // An X looks the same every half turn, so settle on the nearest multiple of PI.
      const targetY = Math.round(g.rotation.y / Math.PI) * Math.PI;
      const k = Math.min(1, dt * 9);
      g.rotation.y += (targetY - g.rotation.y) * k;
      g.rotation.x += (0 - g.rotation.x) * k;
    } else {
      g.rotation.y += dt * spinSpeed;
      g.rotation.x = Math.sin(t.current * 0.9) * 0.18;
    }
  });

  return (
    <group ref={group}>
      {[Math.PI / 4, -Math.PI / 4].map((rz) => (
        <group key={rz} rotation={[0, 0, rz]}>
          <mesh geometry={box}>
            <meshStandardMaterial
              color={color}
              emissive={color}
              emissiveIntensity={0.35}
              transparent
              opacity={0.28}
              depthWrite={false}
            />
          </mesh>
          <lineSegments geometry={edges}>
            <lineBasicMaterial color={color} />
          </lineSegments>
        </group>
      ))}
    </group>
  );
}
