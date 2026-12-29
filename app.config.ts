import type { ExpoConfig } from 'expo/config';

// APP_VARIANT=development gives a separately installable dev build.
// Runtime settings (API URL, Supabase) come from EXPO_PUBLIC_* variables; see .env.example.
const IS_DEV = process.env.APP_VARIANT === 'development';

// Permanent once the first build is uploaded to Google Play.
const BUNDLE_ID = IS_DEV ? 'com.skandaxis.app.dev' : 'com.skandaxis.app';

// Google Maps key for the profile location map (Android). Read at build time from .env.local;
// without it the app builds and shows no map. Restrict the key to this package + signing SHA-1.
const GOOGLE_MAPS_KEY = process.env.GOOGLE_MAPS_ANDROID_API_KEY;

const config: ExpoConfig = {
  name: IS_DEV ? 'Skandaxis (Dev)' : 'Skandaxis',
  slug: 'skandx-mobile',
  // The package name, so no other app (such as an older build) answers this app's sign-in and reset links.
  scheme: BUNDLE_ID,
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  // Follows the phone's light/dark setting; src/theme/ThemeProvider.tsx can override it in the app.
  userInterfaceStyle: 'automatic',
  ios: {
    supportsTablet: true,
    bundleIdentifier: BUNDLE_ID,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#FFFFFF',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
    allowBackup: false,
    // Expo's template and expo-location add these. The app draws over no other app, and the
    // approximate location is enough to fill in a city.
    blockedPermissions: [
      'android.permission.SYSTEM_ALERT_WINDOW',
      'android.permission.ACCESS_FINE_LOCATION',
      // Added by libraries for features the app does not use: old shared storage and biometric unlock.
      'android.permission.READ_EXTERNAL_STORAGE',
      'android.permission.WRITE_EXTERNAL_STORAGE',
      'android.permission.USE_BIOMETRIC',
      'android.permission.USE_FINGERPRINT',
    ],
    ...(GOOGLE_MAPS_KEY ? { config: { googleMaps: { apiKey: GOOGLE_MAPS_KEY } } } : {}),
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: [
    ['expo-router', { sitemap: false }],
    'expo-secure-store',
    'expo-image',
    'expo-web-browser',
    'expo-font',
    [
      'expo-splash-screen',
      {
        // Same navy as the intro screen (INTRO_BACKGROUND in src/theme/tokens.ts), in both
        // light and dark mode, so the native splash hands off to the intro without a flash.
        // No image: assets/splash-icon.png is still the Expo template grid, which would flash
        // white on navy. Add a brand mark here once one exists.
        backgroundColor: '#0B111E',
        dark: { backgroundColor: '#0B111E' },
      },
    ],
    [
      'expo-location',
      {
        // Foreground only: used once to fill in the preferred location on the profile.
        locationWhenInUsePermission:
          'Skandaxis uses your location to fill in your preferred city. Only the city name is saved.',
      },
    ],
    // Release builds: R8 renames an Expo view class that is created by reflection, which crashes
    // the app on launch. Debug builds are unaffected. Re-enable with keep rules before a store build.
    [
      'expo-build-properties',
      {
        android: {
          enableMinifyInReleaseBuilds: false,
        },
      },
    ],
    // Local Windows builds need CMake 4.x for long-path support; see the plugin file.
    './plugins/with-cmake-version.js',
    './plugins/with-gwp-asan-off.js',
  ],
  experiments: {
    typedRoutes: false,
  },
  extra: {
    googleMapsEnabled: !!GOOGLE_MAPS_KEY,
  },
};

export default config;
