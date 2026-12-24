// Root layout: providers (gestures, theme, data, auth), the root stack, and the launch sequence
// (hides the splash and opens the welcome screen for a new user).
import { focusManager, QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader';
import { router, Stack, usePathname, useRootNavigationState, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef } from 'react';
import { AppState, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { loadOnboarded, useOnboarded } from '@/lib/onboarding';
import { retryDelay, shouldRetry } from '@/lib/retry';
import { AuthProvider } from '@/providers/AuthProvider';
import { CompareProvider } from '@/providers/CompareProvider';
import { ThemeProvider, useTheme } from '@/theme';
import { palettes } from '@/theme/tokens';

// Keep the native splash until the first screen is ready.
// Called at module scope, not awaited, as the expo-splash-screen docs require.
SplashScreen.preventAutoHideAsync();
SplashScreen.setOptions({ duration: 200, fade: true });

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: shouldRetry,
      retryDelay,
      staleTime: 60_000,
    },
  },
});

// React Native has no window focus: tell React Query when the app returns to the foreground, so
// stale data (countdowns, new listings) refetches then instead of only on the next screen visit.
if (Platform.OS !== 'web') {
  focusManager.setEventListener((setFocused) => {
    const sub = AppState.addEventListener('change', (state) => setFocused(state === 'active'));
    return () => sub.remove();
  });
}

/**
 * Last-resort screen for a render error anywhere in the app, so a crash never leaves a blank or
 * frozen screen. It sits outside the theme provider, so it uses the light palette directly.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  useEffect(() => {
    console.error('Unhandled render error', error);
    // The error may come before the launch sequence hides the splash, which would cover this screen.
    void SplashScreen.hideAsync();
  }, [error]);
  const c = palettes.light;
  return (
    <View style={[styles.crash, { backgroundColor: c.background }]}>
      <Text style={[styles.crashTitle, { color: c.text }]}>Something went wrong</Text>
      <Text style={[styles.crashBody, { color: c.textMuted }]}>Please try again. If it keeps happening, restart the app.</Text>
      <Pressable accessibilityRole="button" onPress={() => void retry()} style={[styles.crashBtn, { backgroundColor: c.accent }]}>
        <Text style={[styles.crashBtnText, { color: c.onAccent }]}>Try again</Text>
      </Pressable>
    </View>
  );
}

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
          // The back arrow is drawn in icon ink, like every icon; titles keep the text colour.
          headerTintColor: colors.icon,
          headerTitleStyle: { color: colors.text },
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
        {/* Fade, so the tab bar and the property page's action bar (same pill, same spot) blend into each other. */}
        <Stack.Screen name="property/[id]" options={{ title: '', headerBackTitle: 'Back', animation: 'fade' }} />
        <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="compare" options={{ title: 'Compare Properties', presentation: 'modal' }} />
        <Stack.Screen name="auth/sign-in" options={{ title: 'Sign In', headerShown: false }} />
        <Stack.Screen name="auth/sign-up" options={{ title: 'Create Account', headerShown: false }} />
        <Stack.Screen name="auth/forgot-password" options={{ title: 'Reset Password' }} />
        <Stack.Screen name="auth/callback" options={{ headerShown: false, gestureEnabled: false }} />
        <Stack.Screen name="auth/reset-password" options={{ title: 'New Password', headerShown: false }} />
        <Stack.Screen name="advisor/[id]" options={{ title: 'Talk to an Advisor' }} />
        <Stack.Screen name="about" options={{ title: 'About SKANDX' }} />
        <Stack.Screen name="requests" options={{ title: 'Advisor requests' }} />
        <Stack.Screen name="request/[id]" options={{ title: 'Request details' }} />
        <Stack.Screen name="edit-profile" options={{ title: 'Edit profile' }} />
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
  crash: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 12 },
  crashTitle: { fontSize: 20, fontWeight: '600' },
  crashBody: { fontSize: 15, textAlign: 'center', lineHeight: 22 },
  crashBtn: { marginTop: 8, borderRadius: 12, paddingVertical: 12, paddingHorizontal: 28 },
  crashBtnText: { fontSize: 15, fontWeight: '600' },
});
