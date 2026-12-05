import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors } from '../../src/theme/tokens';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const favCount = useTribunStore((s) => s.favoriteMatchIds.length);
  const slipCount = useTribunStore((s) => s.couponSlip.length);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.accentBright,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarStyle: {
          backgroundColor: 'rgba(12, 18, 30, 0.96)',
          borderTopColor: Colors.border,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 58 + (Platform.OS === 'ios' ? insets.bottom : Math.max(insets.bottom, 6)),
          paddingTop: 6,
          paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 12) : 8,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '700',
          letterSpacing: 0.1,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Canlı',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'football' : 'football-outline'}
              size={22}
              color={focused ? Colors.accentBright : Colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bulten"
        options={{
          title: 'Bülten',
          tabBarBadge: slipCount > 0 ? slipCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: Colors.accent,
            color: '#04130C',
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'receipt' : 'receipt-outline'}
              size={21}
              color={focused ? Colors.accentBright : Colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="favoriler"
        options={{
          title: 'Favoriler',
          tabBarBadge: favCount > 0 ? favCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: Colors.gold,
            color: '#04130C',
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'star' : 'star-outline'}
              size={22}
              color={focused ? Colors.accentBright : Colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ligler"
        options={{
          title: 'Ligler',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'trophy' : 'trophy-outline'}
              size={21}
              color={focused ? Colors.accentBright : Colors.textMuted}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profil"
        options={{
          title: 'Tribün',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'person-circle' : 'person-circle-outline'}
              size={23}
              color={focused ? Colors.accentBright : Colors.textMuted}
            />
          ),
        }}
      />
    </Tabs>
  );
}
