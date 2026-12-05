import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { CouponSheet } from '../src/components/CouponSheet';
import { GoalToastBanner } from '../src/components/GoalToastBanner';
import { useTribunStore } from '../src/store/useTribunStore';
import { Colors } from '../src/theme/tokens';

const queryClient = new QueryClient();

function LiveEngineRunner() {
  const tickLiveSimulation = useTribunStore((s) => s.tickLiveSimulation);

  useEffect(() => {
    const id = setInterval(() => {
      tickLiveSimulation();
    }, 5500);
    return () => clearInterval(id);
  }, [tickLiveSimulation]);

  return null;
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <View style={styles.root}>
          <StatusBar style="light" />
          <LiveEngineRunner />
          <Stack
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: Colors.bg },
              animation: 'ios_from_right',
            }}
          >
            <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
            <Stack.Screen
              name="match/[id]"
              options={{
                headerShown: false,
                presentation: 'card',
              }}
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
    backgroundColor: Colors.bg,
  },
});
