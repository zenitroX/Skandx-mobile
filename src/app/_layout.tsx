// Root layout: providers (gestures, theme, data, auth), the root stack, and the launch sequence
// (hides the splash and opens the welcome screen for a new user).
import '@/lib/polyfills';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader';
import { router, Stack, usePathname, useRootNavigationState } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { loadOnboarded, useOnboarded } from '@/lib/onboarding';
import { AuthProvider } from '@/providers/AuthProvider';
import { CompareProvider } from '@/providers/CompareProvider';
import { ThemeProvider, useTheme } from '@/theme';

// Keep the native splash until the first screen is ready.
// Called at module scope, not awaited, as the expo-splash-screen docs require.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 200, fade: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (n) => Math.min(1000 * 2 ** n, 10_000),
      staleTime: 60_000,
    },
  },
});

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold, Newsreader_600SemiBold,
  });
  const onboarded = useOnboarded();
  useEffect(() => {
    void loadOnboarded();
  }, []);

  // Wait for fonts so headings never flash in the system face. On a font error, render with the fallback.
  if (!fontsLoaded && !fontError) return null;
  if (onboarded === null) return null;

  return (
    <GestureHandlerRootView style={styles.flex}>
      <SafeAreaProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <AuthProvider>
              <CompareProvider>
                <RootStack />
                <LaunchSequence onboarded={onboarded} />
              </CompareProvider>
            </AuthProvider>
          </QueryClientProvider>
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const { colors, name } = useTheme();
  return (
    <>
      <StatusBar style={name === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        {/* Transparent so dragging the detail down reveals the list it came from. */}
        <Stack.Screen
          name="listing/[id]"
          options={{
            headerShown: false,
            presentation: 'containedTransparentModal',
            animation: 'fade',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        />
        <Stack.Screen name="property/[id]" options={{ headerShown: false, animation: 'none' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="compare" options={{ title: 'Compare Properties', presentation: 'modal' }} />
        <Stack.Screen name="auth/sign-in" options={{ title: 'Sign In', headerShown: false }} />
        <Stack.Screen name="auth/sign-up" options={{ title: 'Create Account', headerShown: false }} />
        <Stack.Screen name="auth/forgot-password" options={{ title: 'Reset Password' }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="auth/reset-password" options={{ title: 'New Password', headerShown: false }} />
        <Stack.Screen name="advisor/[id]" options={{ title: 'Talk to an Advisor' }} />
        <Stack.Screen name="about" options={{ title: 'About SKANDX' }} />
      </Stack>
    </>
  );
}

interface LaunchSequenceProps {
  onboarded: boolean;
}

/**
 * Runs once when the navigator is ready. A normal launch (at "/") hides the splash and, for a new
 * user, opens the welcome screen. A deep link (for example the sign-in callback) is left alone.
 */
function LaunchSequence({ onboarded }: LaunchSequenceProps) {
  const navReady = !!useRootNavigationState()?.key;
  const pathname = usePathname();
  const done = useRef(false);

  useEffect(() => {
    if (done.current || !navReady) return;
    done.current = true;
    SplashScreen.hide();
    if (!onboarded && pathname === '/') router.push('/welcome');
  }, [navReady, pathname, onboarded]);

  return null;
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
});
