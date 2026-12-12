// Intro shown on launch, above the home screen. On a dark screen the X spins in 3D; a thin light
// line scans top to bottom and the other letters of SKANDX appear as it passes; the X settles into
// the flat wordmark, which then moves into the home header with a shared element transition
// (the intro is popped, so the home screen's boundary takes over the logo tag).
// Full version on first launch, short one afterwards; reduced-motion users get a plain fade.
import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, StyleSheet, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  Easing, useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming,
} from 'react-native-reanimated';

import { IntroX3D } from '@/components/IntroX3D';
import { ScanLine } from '@/components/ScanLine';
import { SkandxLogo } from '@/components/SkandxLogo';
import { INTRO_TIMELINES, type IntroMode } from '@/lib/introTimeline';
import { markIntroSeen } from '@/lib/introState';
import { useOnboarded } from '@/lib/onboarding';
import { LOGO_TAG, softSpring, withSharedBoundary } from '@/lib/sharedTransition';
import { INTRO_BACKGROUND, palettes } from '@/theme';

/** Header wordmark size (must match the home header) and how much larger it starts here. */
const LOGO_SIZE = 26;
const INTRO_SCALE = 2.2;

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

function IntroScreen() {
  const params = useLocalSearchParams<{ mode?: IntroMode }>();
  const mode: IntroMode = params.mode === 'short' ? 'short' : 'full';
  const t = INTRO_TIMELINES[mode];
  const reduced = useReducedMotion();
  const navigation = useNavigation();
  const onboarded = useOnboarded();
  const { height: screenH } = useWindowDimensions();
  const accent = palettes.dark.accent;

  const [logo, setLogo] = useState<Box | null>(null);
  const [xSlot, setXSlot] = useState<{ x: number; width: number } | null>(null);
  const [settle, setSettle] = useState(false);
  const [show3D, setShow3D] = useState(!reduced);
  // The logo only carries the shared tag at hand-off time. Tagged from the start, the push of
  // this screen over home would itself pair the tags and fly the header logo to the centre.
  const [handoff, setHandoff] = useState(false);

  const xIn = useSharedValue(0);
  const scan = useSharedValue(0);
  const scanAlpha = useSharedValue(0);
  const letters = useSharedValue(0);
  const flatX = useSharedValue(reduced ? 1 : 0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const started = useRef(false);

  // Nothing leaves this screen except the timeline.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => true);
    const pending = timers.current;
    return () => {
      sub.remove();
      pending.forEach(clearTimeout);
    };
  }, []);

  const finish = useCallback(() => {
    markIntroSeen();
    if (onboarded === false) {
      router.replace('/welcome');
      return;
    }
    // Pop with a fade so the dark background dissolves while the logo flies to the header.
    navigation.setOptions({ animation: 'fade' });
    requestAnimationFrame(() => {
      if (router.canGoBack()) router.back();
      else router.replace('/');
    });
  }, [navigation, onboarded]);

  const ready = logo !== null && xSlot !== null;
  useEffect(() => {
    if (!ready || started.current) return;
    started.current = true;
    SplashScreen.hide();
    const at = (ms: number, fn: () => void) => timers.current.push(setTimeout(fn, ms));

    if (reduced) {
      letters.value = withTiming(1, { duration: 200 });
      at(600, () => setHandoff(true));
      return;
    }

    xIn.value = withTiming(1, { duration: t.xIn, easing: Easing.out(Easing.cubic) });
    scanAlpha.value = withDelay(t.scanDelay, withTiming(1, { duration: 120 }));
    scan.value = withDelay(t.scanDelay, withTiming(1, { duration: t.scan, easing: Easing.linear }));
    // The line moves at constant speed, so it reaches the wordmark's top edge at a known time.
    const visualHeight = LOGO_SIZE * 1.15 * INTRO_SCALE;
    const wordTop = (logo!.y + logo!.height / 2 - visualHeight / 2) / screenH;
    letters.value = withDelay(
      t.scanDelay + t.scan * Math.max(0, wordTop),
      withTiming(1, { duration: Math.max(220, t.scan * 0.3), easing: Easing.out(Easing.quad) }),
    );

    const scanEnd = t.scanDelay + t.scan;
    at(scanEnd, () => {
      scanAlpha.value = withTiming(0, { duration: 160 });
      setSettle(true);
    });
    // Second half of the settle: the flat amber X takes over from the 3D one.
    at(scanEnd + t.settle * 0.55, () => {
      flatX.value = withTiming(1, { duration: t.settle * 0.45 });
      xIn.value = withTiming(0, { duration: t.settle * 0.45 });
    });
    // Free the GL context before the hand-off; only the flat wordmark moves.
    at(scanEnd + t.settle, () => setShow3D(false));
    at(scanEnd + t.settle + t.hold, () => setHandoff(true));
  }, [ready, reduced, t, logo, screenH, xIn, scan, scanAlpha, letters, flatX]);

  // Leave only after the tag has been committed, so the pop pairs it with the home header.
  useEffect(() => {
    if (!handoff) return;
    const frame = requestAnimationFrame(finish);
    return () => cancelAnimationFrame(frame);
  }, [handoff, finish]);

  // If layout never reports (should not happen), do not trap the user behind the splash.
  useEffect(() => {
    const failSafe = setTimeout(() => {
      SplashScreen.hide();
      if (!started.current) finish();
    }, 4000);
    return () => clearTimeout(failSafe);
  }, [finish]);

  const lettersStyle = useAnimatedStyle(() => ({
    opacity: letters.value,
    transform: [{ translateY: (1 - letters.value) * -3 }],
  }));
  const xStyle = useAnimatedStyle(() => ({ opacity: flatX.value }));
  const x3dStyle = useAnimatedStyle(() => ({
    opacity: xIn.value,
    transform: [{ scale: 0.85 + 0.15 * xIn.value }],
  }));

  // The 3D canvas sits over the X slot of the (scaled) wordmark.
  const canvasSize = LOGO_SIZE * INTRO_SCALE * 1.3;
  let canvasPos: { left: number; top: number } | null = null;
  if (logo && xSlot) {
    const cx = logo.x + logo.width / 2 + (xSlot.x + xSlot.width / 2 - logo.width / 2) * INTRO_SCALE;
    const cy = logo.y + logo.height / 2;
    canvasPos = { left: cx - canvasSize / 2, top: cy - canvasSize / 2 };
  }

  return (
    <View style={styles.screen}>
      <StatusBar style="light" />
      <View style={styles.center}>
        <SkandxLogo
          size={LOGO_SIZE}
          palette="intro"
          sharedTransitionTag={handoff ? LOGO_TAG : undefined}
          sharedTransitionStyle={softSpring}
          lettersStyle={lettersStyle}
          xStyle={xStyle}
          onXLayout={(e: LayoutChangeEvent) => {
            const { x, width } = e.nativeEvent.layout;
            setXSlot({ x, width });
          }}
          style={{ transform: [{ scale: INTRO_SCALE }] }}
        />
      </View>
      <LogoProbe onLayout={setLogo} />

      {show3D && canvasPos ? (
        <Animated.View style={[styles.canvas, canvasPos, { width: canvasSize, height: canvasSize }, x3dStyle]}>
          <IntroX3D size={canvasSize} color={accent} background={INTRO_BACKGROUND} settle={settle} />
        </Animated.View>
      ) : null}

      {!reduced ? <ScanLine progress={scan} opacity={scanAlpha} color={accent} /> : null}
    </View>
  );
}

/**
 * An invisible copy of the header wordmark, centred like the real one, used only to measure its
 * unscaled box. Keeping the measurement off the shared view avoids re-rendering it mid-transition.
 */
function LogoProbe({ onLayout }: { onLayout(box: Box): void }) {
  return (
    <View style={[StyleSheet.absoluteFill, styles.center]} pointerEvents="none">
      <View
        style={styles.probe}
        onLayout={(e) => {
          const { x, y, width, height } = e.nativeEvent.layout;
          onLayout({ x, y, width, height });
        }}
      >
        <SkandxLogo size={LOGO_SIZE} palette="intro" />
      </View>
    </View>
  );
}

export default withSharedBoundary(IntroScreen, 'intro');

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: INTRO_BACKGROUND },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  canvas: { position: 'absolute' },
  probe: { opacity: 0 },
});
