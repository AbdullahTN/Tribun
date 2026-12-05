import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Colors, Radius, TabularNumStyle } from '../theme/tokens';
import { Match } from '../types/sports';
import { TeamBadge } from './TeamBadge';

interface MatchRowProps {
  match: Match;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export function MatchRow({ match, isFavorite, onPress, onToggleFavorite }: MatchRowProps) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const isLive = match.status === 'LIVE';
  const isFT = match.status === 'FT';
  const isNS = match.status === 'NS';

  useEffect(() => {
    if (!isLive) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 0.3, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [isLive, pulseAnim]);

  const homeWinning = !isNS && match.homeScore > match.awayScore;
  const awayWinning = !isNS && match.awayScore > match.homeScore;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.container,
        pressed && styles.pressed,
        match.lastGoalSide ? styles.goalHighlight : null,
      ]}
    >
      {/* Left Time / Status Column */}
      <View style={styles.timeCol}>
        {isLive ? (
          <View style={styles.liveClockWrap}>
            <Animated.View style={[styles.liveDot, { opacity: pulseAnim }]} />
            <Text numberOfLines={1} style={[styles.liveText, TabularNumStyle]}>
              {match.clockDisplay}
            </Text>
          </View>
        ) : (
          <Text
            style={[
              styles.statusText,
              isFT && styles.ftText,
              TabularNumStyle,
            ]}
          >
            {match.clockDisplay}
          </Text>
        )}
      </View>

      {/* Center Teams & Scores */}
      <View style={styles.teamsCol}>
        {/* Home */}
        <View style={styles.teamRow}>
          <TeamBadge team={match.home} size={22} />
          <Text
            numberOfLines={1}
            style={[
              styles.teamName,
              homeWinning && styles.teamNameLeading,
              match.lastGoalSide === 'home' && styles.goalTeamText,
            ]}
          >
            {match.home.name}
          </Text>
          {match.periodScores && match.periodScores.length > 0 && (
            <View style={styles.periodWrap}>
              {match.periodScores.slice(-3).map((p) => (
                <Text key={p.label} style={[styles.periodScore, TabularNumStyle]}>
                  {p.home}
                </Text>
              ))}
            </View>
          )}
          <View
            style={[
              styles.scoreBox,
              match.lastGoalSide === 'home' && styles.scoreBoxFlash,
            ]}
          >
            <Text
              style={[
                styles.scoreText,
                isLive && styles.scoreTextLive,
                homeWinning && styles.scoreTextLeading,
                match.lastGoalSide === 'home' && styles.scoreTextFlash,
                TabularNumStyle,
              ]}
            >
              {isNS ? '-' : match.homeScore}
            </Text>
          </View>
        </View>

        {/* Away */}
        <View style={styles.teamRow}>
          <TeamBadge team={match.away} size={22} />
          <Text
            numberOfLines={1}
            style={[
              styles.teamName,
              awayWinning && styles.teamNameLeading,
              match.lastGoalSide === 'away' && styles.goalTeamText,
            ]}
          >
            {match.away.name}
          </Text>
          {match.periodScores && match.periodScores.length > 0 && (
            <View style={styles.periodWrap}>
              {match.periodScores.slice(-3).map((p) => (
                <Text key={p.label} style={[styles.periodScore, TabularNumStyle]}>
                  {p.away}
                </Text>
              ))}
            </View>
          )}
          <View
            style={[
              styles.scoreBox,
              match.lastGoalSide === 'away' && styles.scoreBoxFlash,
            ]}
          >
            <Text
              style={[
                styles.scoreText,
                isLive && styles.scoreTextLive,
                awayWinning && styles.scoreTextLeading,
                match.lastGoalSide === 'away' && styles.scoreTextFlash,
                TabularNumStyle,
              ]}
            >
              {isNS ? '-' : match.awayScore}
            </Text>
          </View>
        </View>
      </View>

      {/* Favorite Star */}
      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          onToggleFavorite();
        }}
        hitSlop={10}
        style={styles.starBtn}
      >
        <Ionicons
          name={isFavorite ? 'star' : 'star-outline'}
          size={19}
          color={isFavorite ? Colors.gold : Colors.textMuted}
        />
      </Pressable>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    backgroundColor: Colors.bgCard,
  },
  pressed: {
    backgroundColor: Colors.bgCardPressed,
  },
  goalHighlight: {
    backgroundColor: 'rgba(16, 185, 129, 0.10)',
  },
  timeCol: {
    width: 62,
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingRight: 6,
  },
  liveClockWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.liveSoft,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: Radius.sm,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.live,
  },
  liveText: {
    color: Colors.live,
    fontSize: 11,
    fontWeight: '700',
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  ftText: {
    color: Colors.textMuted,
    fontWeight: '700',
  },
  teamsCol: {
    flex: 1,
    gap: 7,
  },
  teamRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  teamName: {
    flex: 1,
    color: Colors.textSecondary,
    fontSize: 14,
    fontWeight: '500',
  },
  teamNameLeading: {
    color: Colors.textPrimary,
    fontWeight: '700',
  },
  goalTeamText: {
    color: Colors.accentBright,
    fontWeight: '800',
  },
  periodWrap: {
    flexDirection: 'row',
    gap: 6,
    marginRight: 4,
  },
  periodScore: {
    color: Colors.textMuted,
    fontSize: 11,
    width: 18,
    textAlign: 'center',
  },
  scoreBox: {
    minWidth: 26,
    height: 22,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  scoreBoxFlash: {
    backgroundColor: Colors.accent,
  },
  scoreText: {
    color: Colors.textSecondary,
    fontSize: 15,
    fontWeight: '700',
  },
  scoreTextLive: {
    color: Colors.textPrimary,
  },
  scoreTextLeading: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  scoreTextFlash: {
    color: '#04130C',
    fontWeight: '900',
  },
  starBtn: {
    paddingLeft: 10,
    paddingVertical: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
