import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme } from '../../src/theme/mackolikTheme';

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const favCount = useTribunStore((s) => s.favoriteMatchIds.length);
  const slipCount = useTribunStore((s) => s.couponSlip.length);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.tabActive,
        tabBarInactiveTintColor: theme.tabInactive,
        tabBarStyle: {
          backgroundColor: theme.tabBarBg,
          borderTopColor: theme.tabBarBorder,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: 56 + (Platform.OS === 'ios' ? insets.bottom : Math.max(insets.bottom, 6)),
          paddingTop: 5,
          paddingBottom: Platform.OS === 'ios' ? Math.max(insets.bottom, 10) : 6,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '700',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Canlı Skor',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'football' : 'football-outline'}
              size={22}
              color={focused ? theme.tabActive : theme.tabInactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="bulten"
        options={{
          title: 'İddaa',
          tabBarBadge: slipCount > 0 ? slipCount : undefined,
          tabBarBadgeStyle: {
            backgroundColor: theme.green,
            color: '#FFFFFF',
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'receipt' : 'receipt-outline'}
              size={21}
              color={focused ? theme.tabActive : theme.tabInactive}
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
            backgroundColor: theme.yellow,
            color: '#0B2239',
            fontSize: 10,
            fontWeight: '800',
          },
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'star' : 'star-outline'}
              size={22}
              color={focused ? theme.tabActive : theme.tabInactive}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="ligler"
        options={{
          title: 'Puan Durumu',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'trophy' : 'trophy-outline'}
              size={21}
              color={focused ? theme.tabActive : theme.tabInactive}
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
              size={22}
              color={focused ? theme.tabActive : theme.tabInactive}
            />
          ),
        }}
      />
    </Tabs>
  );
}
