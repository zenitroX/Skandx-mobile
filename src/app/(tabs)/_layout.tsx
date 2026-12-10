// Bottom tabs: Home, Search, Explore, Profile. Custom floating bar (components/TabBar.tsx) and a
// 240 ms fade-and-shift between screens (the old one fades and slides out, the new one comes in).
import { Tabs, type BottomTabNavigationOptions } from 'expo-router/tabs';
import { Easing } from 'react-native';

import { TabBar } from '@/components/TabBar';
import { flags } from '@/lib/flags';
import { useTheme } from '@/theme';

type SceneInterpolator = NonNullable<BottomTabNavigationOptions['sceneStyleInterpolator']>;

/** Fade plus a slight horizontal slide, in the direction of travel. */
const forFadeShift: SceneInterpolator = ({ current }) => ({
  sceneStyle: {
    opacity: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [0, 1, 0] }),
    transform: [
      { translateX: current.progress.interpolate({ inputRange: [-1, 0, 1], outputRange: [-20, 0, 20] }) },
    ],
  },
});

const motion: BottomTabNavigationOptions = flags.tabMotion
  ? {
      sceneStyleInterpolator: forFadeShift,
      transitionSpec: { animation: 'timing', config: { duration: 240, easing: Easing.out(Easing.cubic) } },
    }
  : {};

export default function TabLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        ...motion,
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="search" options={{ title: 'Search' }} />
      <Tabs.Screen name="explore" options={{ title: 'Explore' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
