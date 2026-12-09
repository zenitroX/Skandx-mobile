import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/providers/AuthProvider';
import { CompareProvider } from '@/providers/CompareProvider';
import { colors } from '@/lib/colors';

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
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <CompareProvider>
            <StatusBar style="dark" />
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.background },
                headerTintColor: colors.textPrimary,
                headerShadowVisible: false,
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="property/[id]" options={{ title: '', headerBackTitle: 'Back' }} />
              <Stack.Screen name="compare" options={{ title: 'Compare Properties', presentation: 'modal' }} />
              <Stack.Screen name="auth/sign-in" options={{ title: 'Sign In', headerShown: false }} />
              <Stack.Screen name="auth/sign-up" options={{ title: 'Create Account', headerShown: false }} />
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

const styles = StyleSheet.create({});
