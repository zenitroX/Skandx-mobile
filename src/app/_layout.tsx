import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useFonts } from 'expo-font';
import {
  Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
} from '@expo-google-fonts/inter';
import { Newsreader_600SemiBold } from '@expo-google-fonts/newsreader';
import { Redirect, Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/providers/AuthProvider';
import { CompareProvider } from '@/providers/CompareProvider';
import { colors } from '@/lib/colors';
import { loadOnboarded, useOnboarded } from '@/lib/onboarding';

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
  // Show the welcome screen once, on first launch. Hooks run before any early return.
  const onboarded = useOnboarded();
  useEffect(() => {
    void loadOnboarded();
  }, []);

  // Wait for fonts so headings never flash in the system face. On a font error, render with the fallback.
  if (!fontsLoaded && !fontError) return null;
  if (onboarded === null) return null;

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CompareProvider>
            <StatusBar style="dark" />
            {onboarded === false ? <Redirect href="/welcome" /> : null}
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.textPrimary,
                headerShadowVisible: false,
              }}
            >
              <Stack.Screen name="welcome" options={{ headerShown: false, gestureEnabled: false }} />
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="property/[id]" options={{ title: '', headerBackTitle: 'Back' }} />
              <Stack.Screen name="compare" options={{ title: 'Compare Properties', presentation: 'modal' }} />
              <Stack.Screen name="auth/sign-in" options={{ title: 'Sign In', headerShown: false }} />
              <Stack.Screen name="auth/sign-up" options={{ title: 'Create Account', headerShown: false }} />
              <Stack.Screen name="auth/reset-password" options={{ title: 'New Password', headerShown: false }} />
              <Stack.Screen name="auth/forgot-password" options={{ title: 'Reset Password' }} />
              <Stack.Screen name="advisor/[id]" options={{ title: 'Talk to an Advisor' }} />
              <Stack.Screen name="about" options={{ title: 'About SKANDX' }} />
            </Stack>
          </CompareProvider>
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
