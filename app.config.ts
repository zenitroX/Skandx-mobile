import type { ExpoConfig } from 'expo/config';

// APP_VARIANT=development gives a separately installable dev build.
// Runtime settings (API URL, Supabase) come from EXPO_PUBLIC_* variables; see .env.example.
const IS_DEV = process.env.APP_VARIANT === 'development';

// TODO: confirm the real bundle identifiers before the first store build.
const BUNDLE_ID = IS_DEV ? 'in.skandx.app.dev' : 'in.skandx.app';

const config: ExpoConfig = {
  name: IS_DEV ? 'SKANDX (Dev)' : 'SKANDX',
  slug: 'skandx-mobile',
  scheme: 'skandx',
  version: '0.1.0',
  orientation: 'portrait',
  icon: './assets/icon.png',
  userInterfaceStyle: 'light',
  ios: {
    supportsTablet: true,
    bundleIdentifier: BUNDLE_ID,
  },
  android: {
    package: BUNDLE_ID,
    adaptiveIcon: {
      backgroundColor: '#E6F4FE',
      foregroundImage: './assets/android-icon-foreground.png',
      backgroundImage: './assets/android-icon-background.png',
      monochromeImage: './assets/android-icon-monochrome.png',
    },
    predictiveBackGestureEnabled: false,
  },
  web: {
    favicon: './assets/favicon.png',
  },
  plugins: ['expo-router', 'expo-secure-store', 'expo-image', 'expo-web-browser', 'expo-font'],
  experiments: {
    typedRoutes: false,
  },
};

export default config;
