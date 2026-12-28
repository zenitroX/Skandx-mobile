import { PlatformPressable } from 'expo-router/react-navigation';
import { Tabs, type BottomTabBarButtonProps } from 'expo-router/tabs';
import { useEffect } from 'react';
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/Ionicons';
import { ProfileAvatar } from '@/components/ProfileAvatar';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { FLOATING_BAR_HEIGHT, FLOATING_BAR_INSET, FLOATING_BAR_RADIUS, floatingBarFrame } from '@/lib/floatingBar';
import { fonts } from '@/lib/typography';

// In bar order. `icon` is the filled Ionicons name; a closed tab uses its outline form.
const TABS = [
  { name: 'index', label: 'Home', icon: 'home' },
  { name: 'listings', label: 'Listings', icon: 'search' },
  { name: 'saved', label: 'Saved', icon: 'heart' },
  { name: 'profile', label: 'Profile', icon: 'person' },
] as const;

type Tab = (typeof TABS)[number];

const ICON_SIZE = 20;
const SLIDE = { duration: 240, easing: Easing.out(Easing.cubic) };
const CAPSULE_HEIGHT = FLOATING_BAR_HEIGHT - 2 * FLOATING_BAR_INSET;

/**
 * An icon over its label. The tab bar keeps its own colours and the lighter icon weight.
 * Signed in, Profile shows the person's picture, ringed in the face's colour.
 */
function TabFace({ tab, open, color }: { tab: Tab; open: boolean; color: string }) {
  const styles = useLegacyStyles(makeStyles);
  const icon = (
    <Ionicons name={open ? tab.icon : (`${tab.icon}-outline` as const)} size={ICON_SIZE} color={color} keepColor thick={false} />
  );
  return (
    <View style={styles.face}>
      {tab.name === 'profile' ? <ProfileAvatar size={ICON_SIZE + 2} ring={color} fallback={icon} /> : icon}
      {/* A fixed text size keeps the label inside the 56 dp bar. */}
      <Text style={[styles.label, { color }]} numberOfLines={1} allowFontScaling={false}>
        {tab.label}
      </Text>
    </View>
  );
}

/**
 * One tab. It fades from its white face to its dark one as the yellow capsule arrives, so the
 * label stays readable while the capsule is on its way.
 */
function TabButton({
  tab,
  index,
  position,
  ...props
}: BottomTabBarButtonProps & { tab: Tab; index: number; position: SharedValue<number> }) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  const focused = props['aria-selected'] === true;

  useEffect(() => {
    if (focused) position.set(withTiming(index, SLIDE));
  }, [focused, index, position]);

  // The opacities follow how far the capsule is from this tab.
  const closedFace = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.abs(position.value - index)) }));
  const openFace = useAnimatedStyle(() => ({ opacity: Math.max(0, 1 - Math.abs(position.value - index)) }));

  return (
    <PlatformPressable
      {...props}
      style={[props.style, styles.tabButton]}
      // The default ripple is borderless and would spread past the tab.
      android_ripple={{ borderless: false, color: colors.rippleOnDark }}
    >
      <Animated.View style={closedFace}>
        <TabFace tab={tab} open={false} color={colors.navInactive} />
      </Animated.View>
      <Animated.View style={[styles.openFace, openFace]}>
        <TabFace tab={tab} open color={colors.onAccent} />
      </Animated.View>
    </PlatformPressable>
  );
}

/** The yellow capsule behind the tabs. It moves by transform only, so nothing is laid out again. */
function Capsule({ position, width }: { position: SharedValue<number>; width: number }) {
  const styles = useLegacyStyles(makeStyles);
  const slide = useAnimatedStyle(() => ({ transform: [{ translateX: position.value * width }] }));
  return <Animated.View style={[styles.capsule, { width }, slide]} />;
}

export default function TabLayout() {
  const colors = useLegacyColors();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const frame = floatingBarFrame(width, insets.bottom);
  // The tabs share the bar's inner width equally.
  const tabWidth = (width - frame.left - frame.right - 2 * FLOATING_BAR_INSET) / TABS.length;
  const position = useSharedValue(0);

  return (
    <Tabs
      screenOptions={{
        // Like the website, each tab draws its own logo or serif page title (and the
        // status-bar inset) instead of a navigation title bar.
        headerShown: false,
        tabBarBackground: () => <Capsule position={position} width={tabWidth} />,
        // Floating, rounded tab bar in the deep blue. The fill is opaque, so nothing shows
        // through behind it.
        tabBarStyle: {
          position: 'absolute',
          // The navigator's base style sets start/end: 0, and on iOS and Android start/end
          // win over left/right, so set both or the bar stretches edge to edge.
          start: frame.left,
          end: frame.right,
          ...frame,
          height: FLOATING_BAR_HEIGHT,
          paddingTop: 0,
          paddingBottom: 0,
          // The same inset as the property bar, so the two pills share their edges.
          paddingHorizontal: FLOATING_BAR_INSET,
          borderRadius: FLOATING_BAR_RADIUS,
          borderTopWidth: 0,
          backgroundColor: colors.brandDeep,
          // No shadow: the navigator adds elevation 8 by default.
          elevation: 0,
        },
        // This wrapper clips the Android press ripple to the capsule's shape. Rounding the
        // button itself leaves the ripple square.
        tabBarItemStyle: { marginVertical: FLOATING_BAR_INSET, borderRadius: CAPSULE_HEIGHT / 2, overflow: 'hidden' },
      }}
    >
      {TABS.map((tab, index) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.label,
            tabBarAccessibilityLabel: tab.label,
            tabBarButton: (props) => <TabButton {...props} tab={tab} index={index} position={position} />,
          }}
        />
      ))}
    </Tabs>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  tabButton: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 0,
    paddingHorizontal: 0,
  },
  openFace: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    justifyContent: 'center',
  },
  face: { alignItems: 'center', gap: 1 },
  label: { fontSize: 12, lineHeight: 15, fontFamily: fonts.sansSemi },
  capsule: {
    position: 'absolute',
    top: FLOATING_BAR_INSET,
    left: FLOATING_BAR_INSET,
    height: CAPSULE_HEIGHT,
    borderRadius: CAPSULE_HEIGHT / 2,
    backgroundColor: colors.accent,
  },
});
