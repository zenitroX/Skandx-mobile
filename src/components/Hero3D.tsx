/* eslint-disable react/no-unknown-property -- R3F elements take three.js object props (intensity, geometry, …). */
// The home screen's one real 3D scene (flag: homeHero3D): a wireframe icosahedron with a faint
// glass core, floating and turning slowly. It waits for the single GL slot (the intro holds it at
// launch) and renders a flat placeholder until then; unmounting frees the context.
import { Canvas, useFrame } from '@react-three/fiber/native';
import { useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import * as THREE from 'three';

import { useGLSlot } from '@/lib/glSlot';
import { useTheme } from '@/theme';

export interface Hero3DProps {
  height?: number;
  style?: StyleProp<ViewStyle>;
}

export function Hero3D({ height = 170, style }: Hero3DProps) {
  const { colors } = useTheme();
  const hasSlot = useGLSlot('home-hero');
  const renderer = useRef<THREE.WebGLRenderer | null>(null);

  useEffect(
    () => () => {
      renderer.current?.dispose();
      renderer.current = null;
    },
    [],
  );

  return (
    <View style={[styles.box, { height, backgroundColor: colors.surface }, style]} pointerEvents="none">
      {hasSlot ? (
        <Canvas
          style={StyleSheet.absoluteFill}
          camera={{ position: [0, 0, 5], fov: 40 }}
          onCreated={({ gl }) => {
            renderer.current = gl;
            gl.setClearColor(colors.surface, 1);
          }}
        >
          <ambientLight intensity={0.7} />
          <directionalLight position={[3, 4, 5]} intensity={1} />
          <FloatingShape color={colors.accent} />
        </Canvas>
      ) : null}
    </View>
  );
}

function FloatingShape({ color }: { color: string }) {
  const mesh = useRef<THREE.Group>(null);
  const t = useRef(0);
  const geometry = useMemo(() => new THREE.IcosahedronGeometry(1.15, 0), []);
  const wire = useMemo(() => new THREE.EdgesGeometry(geometry), [geometry]);
  useEffect(
    () => () => {
      wire.dispose();
      geometry.dispose();
    },
    [geometry, wire],
  );

  useFrame((_, dt) => {
    const g = mesh.current;
    if (!g) return;
    t.current += dt;
    g.rotation.y += dt * 0.35;
    g.rotation.x += dt * 0.12;
    g.position.y = Math.sin(t.current * 0.8) * 0.12;
  });

  return (
    <group ref={mesh}>
      <mesh geometry={geometry}>
        <meshStandardMaterial color={color} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <lineSegments geometry={wire}>
        <lineBasicMaterial color={color} />
      </lineSegments>
    </group>
  );
}

const styles = StyleSheet.create({
  box: { borderRadius: 18, overflow: 'hidden', marginHorizontal: 16, marginTop: 4, marginBottom: 8 },
});
