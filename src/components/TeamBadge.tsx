import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { TeamInfo } from '../types/sports';

interface TeamBadgeProps {
  team: TeamInfo;
  size?: number;
}

export function TeamBadge({ team, size = 26 }: TeamBadgeProps) {
  const fontSize = Math.max(9, Math.round(size * 0.34));
  const isLightPrimary =
    team.primaryColor.toUpperCase() === '#E2E8F0' ||
    team.primaryColor.toUpperCase() === '#CBD5E1' ||
    team.primaryColor.toUpperCase() === '#FFFFFF';

  return (
    <View
      style={[
        styles.badge,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: team.primaryColor,
          borderColor: team.secondaryColor,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        style={[
          styles.label,
          {
            fontSize,
            color: isLightPrimary ? '#0F172A' : '#FFFFFF',
          },
        ]}
      >
        {team.shortName.slice(0, 3)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    overflow: 'hidden',
  },
  label: {
    fontWeight: '800',
    letterSpacing: -0.3,
  },
});
