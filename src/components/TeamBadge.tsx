import React, { useState } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { TeamInfo } from '../types/sports';

interface TeamBadgeProps {
  team: TeamInfo;
  size?: number;
}

export function TeamBadge({ team, size = 22 }: TeamBadgeProps) {
  const [imgError, setImgError] = useState(false);

  if (team.logo && !imgError) {
    return (
      <Image
        source={{ uri: team.logo }}
        style={{ width: size, height: size }}
        resizeMode="contain"
        onError={() => setImgError(true)}
      />
    );
  }

  const fontSize = Math.max(8, Math.round(size * 0.36));
  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: team.primaryColor || '#0B2239',
        },
      ]}
    >
      <Text numberOfLines={1} style={[styles.label, { fontSize }]}>
        {team.shortName.slice(0, 3)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  label: {
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
