import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CouponSheet } from '../src/components/CouponSheet';
import { GoalToastBanner } from '../src/components/GoalToastBanner';
import { useTribunStore } from '../src/store/useTribunStore';
import { getTheme } from '../src/theme/mackolikTheme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 20_000,
      retry: 1,
    },
  },
});

function RealLivePoller() {
  const loadMatches = useTribunStore((s) => s.loadMatches);

  useEffect(() => {
    loadMatches();
    const timer = setInterval(() => {
      loadMatches({ silent: true });
    }, 20_000);
    return () => clearInterval(timer);
  }, [loadMatches]);

  return null;
}

export default function RootLayout() {
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <View style={[styles.root, { backgroundColor: theme.bg }]}>
          <StatusBar style="light" />
          <RealLivePoller />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: theme.bg },
              animation: 'ios_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="match/[id]"
              options={{ headerShown: false, presentation: 'card' }}
            />
          </Stack>
          <GoalToastBanner />
          <CouponSheet />
        </View>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
