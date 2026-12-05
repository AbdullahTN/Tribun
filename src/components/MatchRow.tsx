import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { MackolikPalette, TabularNum } from '../theme/mackolikTheme';
import { Match } from '../types/sports';
import { TeamBadge } from './TeamBadge';

interface MatchRowProps {
  match: Match;
  theme: MackolikPalette;
  isFavorite: boolean;
  onPress: () => void;
  onToggleFavorite: () => void;
}

export function MatchRow({
  match,
  theme,
  isFavorite,
  onPress,
  onToggleFavorite,
}: MatchRowProps) {
  const pulse = useRef(new Animated.Value(1)).current;
  const isLive = match.status === 'LIVE';
  const isHT = match.status === 'HT';
  const isNS = match.status === 'NS';
  const isPostponed = match.status === 'POSTPONED';

  useEffect(() => {
    if (!isLive) return;
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.35, duration: 700, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: true }),
      ])
    );
    anim.start();
    return () => anim.stop();
  }, [isLive, pulse]);

  const homeWon = !isNS && !isPostponed && match.homeScore > match.awayScore;
  const awayWon = !isNS && !isPostponed && match.awayScore > match.homeScore;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.mainRow,
        {
          backgroundColor: match.goalFlashSide ? theme.greenSoft : theme.surface,
          borderTopColor: theme.border,
        },
        pressed && { backgroundColor: theme.rowPressed },
      ]}
    >
      {/* Favorite Star */}
      <Pressable
        onPress={(e) => {
          e.stopPropagation?.();
          onToggleFavorite();
        }}
        hitSlop={8}
        style={styles.starCol}
      >
        <Ionicons
          name={isFavorite ? 'star' : 'star-outline'}
          size={16}
          color={isFavorite ? theme.yellow : theme.textMuted}
        />
      </Pressable>

      {/* Clock / Status */}
      <View style={styles.clockCol}>
        {isLive ? (
          <View style={styles.liveClockRow}>
            <Animated.View
              style={[styles.liveDot, { backgroundColor: theme.red, opacity: pulse }]}
            />
            <Text numberOfLines={1} style={[styles.clockLive, { color: theme.red }, TabularNum]}>
              {match.clockDisplay}
            </Text>
          </View>
        ) : (
          <Text
            numberOfLines={1}
            style={[
              styles.clockNormal,
              {
                color: isHT
                  ? theme.orange
                  : isPostponed
                    ? theme.red
                    : isNS
                      ? theme.textPrimary
                      : theme.textMuted,
              },
              TabularNum,
            ]}
          >
            {match.clockDisplay}
          </Text>
        )}
      </View>

      {/* Home Team */}
      <View style={styles.homeCol}>
        {match.homeRedCards > 0 && (
          <View style={[styles.redCard, { backgroundColor: theme.red }]} />
        )}
        <Text
          numberOfLines={1}
          style={[
            styles.teamName,
            styles.homeText,
            { color: homeWon || isLive ? theme.textPrimary : theme.textSecondary },
            homeWon && styles.teamBold,
          ]}
        >
          {match.home.name}
        </Text>
        <TeamBadge team={match.home} size={20} />
      </View>

      {/* Score Box + HT */}
      <View style={styles.scoreCol}>
        <View
          style={[
            styles.scoreBox,
            {
              backgroundColor: match.goalFlashSide
                ? theme.scoreFlashBg
                : isLive || isHT
                  ? theme.scoreLiveBg
                  : theme.scoreBoxBg,
            },
          ]}
        >
          <Text
            style={[
              styles.scoreText,
              {
                color:
                  isLive || isHT || match.goalFlashSide
                    ? theme.scoreLiveText
                    : theme.scoreBoxText,
              },
              TabularNum,
            ]}
          >
            {isNS || isPostponed ? 'v' : `${match.homeScore} - ${match.awayScore}`}
          </Text>
        </View>
        {match.halfTimeScore ? (
          <Text style={[styles.htText, { color: theme.textMuted }, TabularNum]}>
            {match.halfTimeScore}
          </Text>
        ) : match.periodScores && match.periodScores.length > 0 ? (
          <Text numberOfLines={1} style={[styles.htText, { color: theme.textMuted }, TabularNum]}>
            {match.periodScores.map((p) => `${p.home}-${p.away}`).join(' ')}
          </Text>
        ) : null}
      </View>

      {/* Away Team */}
      <View style={styles.awayCol}>
        <TeamBadge team={match.away} size={20} />
        <Text
          numberOfLines={1}
          style={[
            styles.teamName,
            { color: awayWon || isLive ? theme.textPrimary : theme.textSecondary },
            awayWon && styles.teamBold,
          ]}
        >
          {match.away.name}
        </Text>
        {match.awayRedCards > 0 && (
          <View style={[styles.redCard, { backgroundColor: theme.red }]} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    minHeight: 48,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  starCol: {
    width: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clockCol: {
    width: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 4,
  },
  liveClockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  liveDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
  },
  clockLive: {
    fontSize: 11,
    fontWeight: '800',
  },
  clockNormal: {
    fontSize: 11,
    fontWeight: '700',
  },
  homeCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 6,
    paddingRight: 6,
  },
  awayCol: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
    gap: 6,
    paddingLeft: 6,
  },
  teamName: {
    fontSize: 12.5,
    fontWeight: '500',
    flexShrink: 1,
  },
  homeText: {
    textAlign: 'right',
  },
  teamBold: {
    fontWeight: '800',
  },
  redCard: {
    width: 6,
    height: 9,
    borderRadius: 1,
  },
  scoreCol: {
    width: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBox: {
    minWidth: 46,
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreText: {
    fontSize: 13,
    fontWeight: '900',
  },
  htText: {
    fontSize: 9.5,
    fontWeight: '600',
    marginTop: 2,
  },
});
