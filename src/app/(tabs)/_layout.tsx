import { PlatformPressable } from 'expo-router/react-navigation';
import { Tabs, type BottomTabBarButtonProps } from 'expo-router/tabs';
import { StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@/components/Ionicons';
import { useLegacyColors, useLegacyStyles, type LegacyColors } from '@/theme/legacy';
import { fonts } from '@/lib/typography';

// Compact floating pill, centred above the system navigation area.
const BAR_HEIGHT = 56;
const BAR_RADIUS = BAR_HEIGHT / 2;
const BAR_MAX_WIDTH = 280;
const ICON_SIZE = 22;
const ITEM_INSET = 3;

/**
 * The default tab button uses a borderless ripple on Android, which spreads past the
 * rounded bar. A bounded ripple stays inside the tab, which is itself a clipped pill.
 */
function TabButton(props: BottomTabBarButtonProps) {
  const colors = useLegacyColors();
  const styles = useLegacyStyles(makeStyles);
  return (
    <PlatformPressable
      {...props}
      // The default tab padding is sized for a taller bar; centre the icon and label instead.
      style={[props.style, styles.tabButton]}
      android_ripple={{ borderless: false, color: colors.rippleOnDark }}
    />
  );
}

export default function TabLayout() {
  const colors = useLegacyColors();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const side = Math.max(32, (width - BAR_MAX_WIDTH) / 2);

  return (
    <Tabs
      screenOptions={{
        // On the deep navy bar: amber for the open tab, soft white for the others.
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.navInactive,
        // Like the website, each tab draws its own logo or serif page title (and the
        // status-bar inset) instead of a navigation title bar.
        headerShown: false,
        // Floating, rounded tab bar in the deep navy. The fill is opaque, so nothing shows
        // through behind it.
        tabBarButton: (props) => <TabButton {...props} />,
        tabBarStyle: {
          position: 'absolute',
          // The navigator's base style sets start/end: 0, and on iOS and Android start/end
          // win over left/right, so set both or the bar stretches edge to edge.
          start: side,
          end: side,
          left: side,
          right: side,
          // Sit above the home indicator / Android navigation buttons, not under them.
          bottom: Math.max(insets.bottom, 12) + 4,
          height: BAR_HEIGHT,
          paddingTop: 0,
          paddingBottom: 0,
          borderRadius: BAR_RADIUS,
          borderTopWidth: 0,
          backgroundColor: colors.brandDeep,
          // No shadow: the navigator adds elevation 8 by default.
          elevation: 0,
        },
        tabBarItemStyle: {
          margin: ITEM_INSET,
          borderRadius: BAR_RADIUS - ITEM_INSET,
          overflow: 'hidden',
        },
        tabBarLabelStyle: { fontSize: 11, fontFamily: fonts.sansMedium, marginTop: 1 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? 'home' : 'home-outline'} size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="listings"
        options={{
          title: 'Listings',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? 'search' : 'search-outline'} size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <Ionicons name={focused ? 'person' : 'person-outline'} size={ICON_SIZE} color={color as string} />
          ),
        }}
      />
      {/* Main's Search and Explore screens stay in the app but are not tabs in this design. */}
      <Tabs.Screen name="search" options={{ href: null }} />
    </Tabs>
  );
}

const makeStyles = (colors: LegacyColors) => StyleSheet.create({
  tabButton: { justifyContent: 'center', paddingVertical: 0 },
});
