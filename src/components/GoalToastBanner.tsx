import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../store/useTribunStore';

export function GoalToastBanner() {
  const activeAlert = useTribunStore((s) => s.activeAlert);
  const dismissAlert = useTribunStore((s) => s.dismissAlert);
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const translateY = useRef(new Animated.Value(-120)).current;

  useEffect(() => {
    if (!activeAlert) return;
    Animated.spring(translateY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 16,
      stiffness: 170,
    }).start();

    const timer = setTimeout(() => {
      Animated.timing(translateY, {
        toValue: -120,
        duration: 240,
        useNativeDriver: true,
      }).start(() => dismissAlert());
    }, 5000);

    return () => clearTimeout(timer);
  }, [activeAlert, dismissAlert, translateY]);

  if (!activeAlert) return null;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        { top: insets.top + 8, transform: [{ translateY }] },
      ]}
    >
      <Pressable
        onPress={() => {
          const id = activeAlert.matchId;
          dismissAlert();
          router.push(`/match/${id}`);
        }}
        style={styles.pill}
      >
        <View style={styles.iconBox}>
          <Ionicons name="football" size={18} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.title} numberOfLines={1}>
            {activeAlert.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {activeAlert.subtitle}
          </Text>
        </View>
        <Pressable onPress={dismissAlert} hitSlop={8}>
          <Ionicons name="close" size={18} color="#C6EBD8" />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#008C4A',
    borderRadius: 14,
    paddingHorizontal: 13,
    paddingVertical: 11,
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 10,
  },
  iconBox: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  subtitle: {
    color: '#E6F9EF',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 1,
  },
});
