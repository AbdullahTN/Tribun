import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../store/useTribunStore';
import { Colors, Radius } from '../theme/tokens';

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
    }, 4500);

    return () => clearTimeout(timer);
  }, [activeAlert, dismissAlert, translateY]);

  if (!activeAlert) return null;

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          top: insets.top + 8,
          transform: [{ translateY }],
        },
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
        <View style={styles.iconCircle}>
          <Ionicons
            name={activeAlert.sport === 'basketball' ? 'basketball' : 'football'}
            size={18}
            color="#04130C"
          />
        </View>
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={1}>
            {activeAlert.title}
          </Text>
          <Text style={styles.subtitle} numberOfLines={1}>
            {activeAlert.subtitle}
          </Text>
        </View>
        <Pressable onPress={dismissAlert} hitSlop={8}>
          <Ionicons name="close" size={18} color={Colors.textSecondary} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: 'absolute',
    left: 16,
    right: 16,
    zIndex: 999,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#0E1F1A',
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: Radius.xl,
    paddingHorizontal: 14,
    paddingVertical: 11,
    shadowColor: '#000',
    shadowOpacity: 0.45,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  iconCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.accentBright,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flex: 1,
  },
  title: {
    color: Colors.accentBright,
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  subtitle: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
});
