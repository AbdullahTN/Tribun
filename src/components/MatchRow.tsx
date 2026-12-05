import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { MackolikPalette, TabularNum } from '../theme/mackolikTheme';
import { CouponPick, Match } from '../types/sports';
import { TeamBadge } from './TeamBadge';

interface MatchRowProps {
  match: Match;
  theme: MackolikPalette;
  isFavorite: boolean;
  showOdds?: boolean;
  couponSlip?: CouponPick[];
  onPress: () => void;
  onToggleFavorite: () => void;
  onPickOdd?: (pick: CouponPick) => void;
}

export function MatchRow({
  match,
  theme,
  isFavorite,
  showOdds = false,
  couponSlip = [],
  onPress,
  onToggleFavorite,
  onPickOdd,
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

  const isOddSelected = (market: string, sel: string) =>
    couponSlip.some(
      (p) => p.matchId === match.id && p.marketLabel === market && p.selection === sel
    );

  const handleOdd = (marketLabel: string, selection: string, odd?: number) => {
    if (!odd || !onPickOdd) return;
    onPickOdd({
      matchId: match.id,
      matchLabel: `${match.home.name} - ${match.away.name}`,
      sport: match.sport,
      marketLabel,
      selection,
      odd,
    });
  };

  return (
    <View
      style={[
        styles.wrapper,
        {
          backgroundColor: match.goalFlashSide ? theme.greenSoft : theme.surface,
          borderTopColor: theme.border,
        },
      ]}
    >
      {/* Classic Maçkolik Single-Line Horizontal Row */}
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.mainRow,
          pressed && { backgroundColor: theme.rowPressed },
        ]}
      >
        {/* Left: Favorite Star + Status/Minute */}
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

        {/* Center-Left: Home Team (Right-aligned) + Red Cards + Logo */}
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

        {/* Center: Iconic Maçkolik Score Box + İY Half-Time underneath */}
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
                  color: isLive || isHT || match.goalFlashSide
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
            <Text
              numberOfLines={1}
              style={[styles.htText, { color: theme.textMuted }, TabularNum]}
            >
              {match.periodScores.map((p) => `${p.home}-${p.away}`).join(' ')}
            </Text>
          ) : null}
        </View>

        {/* Center-Right: Logo + Away Team (Left-aligned) + Red Cards */}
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

      {/* Optional Classic Maçkolik İddaa Odds Strip */}
      {showOdds && match.odds && (match.odds.ms1 || match.odds.ms2) && (
        <View style={[styles.oddsStrip, { backgroundColor: theme.surfaceAlt, borderTopColor: theme.border }]}>
          <Text style={[styles.iddaaTag, { color: theme.green }]}>İDDAA</Text>
          {match.odds.ms1 && (
            <Pressable
              onPress={() => handleOdd('MS', '1', match.odds?.ms1)}
              style={[
                styles.oddChip,
                {
                  backgroundColor: isOddSelected('MS', '1') ? theme.green : theme.surface,
                  borderColor: isOddSelected('MS', '1') ? theme.green : theme.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.oddKey,
                  { color: isOddSelected('MS', '1') ? '#FFFFFF' : theme.textMuted },
                ]}
              >
                1
              </Text>
              <Text
                style={[
                  styles.oddVal,
                  { color: isOddSelected('MS', '1') ? '#FFFFFF' : theme.textPrimary },
                  TabularNum,
                ]}
              >
                {match.odds.ms1.toFixed(2)}
              </Text>
            </Pressable>
          )}
          {match.odds.msX && (
            <Pressable
              onPress={() => handleOdd('MS', 'X', match.odds?.msX)}
              style={[
                styles.oddChip,
                {
                  backgroundColor: isOddSelected('MS', 'X') ? theme.green : theme.surface,
                  borderColor: isOddSelected('MS', 'X') ? theme.green : theme.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.oddKey,
                  { color: isOddSelected('MS', 'X') ? '#FFFFFF' : theme.textMuted },
                ]}
              >
                X
              </Text>
              <Text
                style={[
                  styles.oddVal,
                  { color: isOddSelected('MS', 'X') ? '#FFFFFF' : theme.textPrimary },
                  TabularNum,
                ]}
              >
                {match.odds.msX.toFixed(2)}
              </Text>
            </Pressable>
          )}
          {match.odds.ms2 && (
            <Pressable
              onPress={() => handleOdd('MS', '2', match.odds?.ms2)}
              style={[
                styles.oddChip,
                {
                  backgroundColor: isOddSelected('MS', '2') ? theme.green : theme.surface,
                  borderColor: isOddSelected('MS', '2') ? theme.green : theme.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.oddKey,
                  { color: isOddSelected('MS', '2') ? '#FFFFFF' : theme.textMuted },
                ]}
              >
                2
              </Text>
              <Text
                style={[
                  styles.oddVal,
                  { color: isOddSelected('MS', '2') ? '#FFFFFF' : theme.textPrimary },
                  TabularNum,
                ]}
              >
                {match.odds.ms2.toFixed(2)}
              </Text>
            </Pressable>
          )}
          {match.odds.overOdd && (
            <Pressable
              onPress={() =>
                handleOdd(`${match.odds?.overLine || '2.5'} Üst`, 'ÜST', match.odds?.overOdd)
              }
              style={[
                styles.oddChip,
                {
                  backgroundColor: isOddSelected(`${match.odds?.overLine || '2.5'} Üst`, 'ÜST')
                    ? theme.green
                    : theme.surface,
                  borderColor: isOddSelected(`${match.odds?.overLine || '2.5'} Üst`, 'ÜST')
                    ? theme.green
                    : theme.borderStrong,
                },
              ]}
            >
              <Text
                style={[
                  styles.oddKey,
                  {
                    color: isOddSelected(`${match.odds?.overLine || '2.5'} Üst`, 'ÜST')
                      ? '#FFFFFF'
                      : theme.textMuted,
                  },
                ]}
              >
                {match.odds.overLine || '2.5'}Ü
              </Text>
              <Text
                style={[
                  styles.oddVal,
                  {
                    color: isOddSelected(`${match.odds?.overLine || '2.5'} Üst`, 'ÜST')
                      ? '#FFFFFF'
                      : theme.textPrimary,
                  },
                  TabularNum,
                ]}
              >
                {match.odds.overOdd.toFixed(2)}
              </Text>
            </Pressable>
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  mainRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    paddingHorizontal: 8,
    minHeight: 48,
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
  oddsStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    gap: 6,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  iddaaTag: {
    fontSize: 9.5,
    fontWeight: '900',
    letterSpacing: 0.4,
    marginRight: 2,
  },
  oddChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 7,
    paddingVertical: 3.5,
    borderRadius: 4,
    borderWidth: 1,
  },
  oddKey: {
    fontSize: 10,
    fontWeight: '700',
  },
  oddVal: {
    fontSize: 11,
    fontWeight: '800',
  },
});
