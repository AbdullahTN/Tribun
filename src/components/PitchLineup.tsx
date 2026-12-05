import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { Colors, Radius, TabularNumStyle } from '../theme/tokens';
import { TeamInfo, TeamLineup } from '../types/sports';

interface PitchLineupProps {
  home: TeamInfo;
  away: TeamInfo;
  homeLineup?: TeamLineup;
  awayLineup?: TeamLineup;
}

const ROW_Y_PCT: Record<number, number> = {
  0: 88, // GK
  1: 69, // DEF
  2: 49, // MID
  3: 30, // AM
  4: 13, // FWD
};

function getRatingColor(rating: number) {
  if (rating >= 8.0) return Colors.blue;
  if (rating >= 7.3) return Colors.accent;
  return Colors.gold;
}

export function PitchLineup({ home, away, homeLineup, awayLineup }: PitchLineupProps) {
  const [side, setSide] = useState<'home' | 'away'>('home');
  const activeTeam = side === 'home' ? home : away;
  const activeLineup = side === 'home' ? homeLineup : awayLineup;

  if (!homeLineup && !awayLineup) {
    return (
      <View style={styles.emptyCard}>
        <Text style={styles.emptyTitle}>İlk 11 henüz açıklanmadı</Text>
        <Text style={styles.emptySub}>
          Maç saatinden yaklaşık 1 saat önce resmi kadrolar ve 2D saha dizilişi burada görünür.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {/* Team Toggle Segmented Control */}
      <View style={styles.segmented}>
        <Pressable
          onPress={() => setSide('home')}
          style={[styles.segBtn, side === 'home' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, side === 'home' && styles.segTextActive]} numberOfLines={1}>
            {home.name} {homeLineup ? `(${homeLineup.formation})` : ''}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSide('away')}
          style={[styles.segBtn, side === 'away' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, side === 'away' && styles.segTextActive]} numberOfLines={1}>
            {away.name} {awayLineup ? `(${awayLineup.formation})` : ''}
          </Text>
        </Pressable>
      </View>

      {activeLineup && (
        <>
          {/* 2D Football Pitch */}
          <View style={styles.pitchContainer}>
            <Svg width="100%" height="100%" viewBox="0 0 320 420" style={StyleSheet.absoluteFill}>
              {/* Grass Stripes */}
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <Rect
                  key={i}
                  x="0"
                  y={i * 60}
                  width="320"
                  height="60"
                  fill={i % 2 === 0 ? Colors.pitchDark : Colors.pitchLight}
                />
              ))}
              {/* Pitch Outline */}
              <Rect
                x="12"
                y="12"
                width="296"
                height="396"
                fill="none"
                stroke={Colors.pitchLine}
                strokeWidth="2"
              />
              {/* Halfway Line */}
              <Line x1="12" y1="210" x2="308" y2="210" stroke={Colors.pitchLine} strokeWidth="2" />
              <Circle cx="160" cy="210" r="38" fill="none" stroke={Colors.pitchLine} strokeWidth="2" />
              <Circle cx="160" cy="210" r="3" fill={Colors.pitchLine} />
              {/* Top Penalty Area */}
              <Rect x="72" y="12" width="176" height="58" fill="none" stroke={Colors.pitchLine} strokeWidth="2" />
              <Rect x="115" y="12" width="90" height="22" fill="none" stroke={Colors.pitchLine} strokeWidth="2" />
              {/* Bottom Penalty Area */}
              <Rect x="72" y="350" width="176" height="58" fill="none" stroke={Colors.pitchLine} strokeWidth="2" />
              <Rect x="115" y="386" width="90" height="22" fill="none" stroke={Colors.pitchLine} strokeWidth="2" />
            </Svg>

            {/* Players Overlay */}
            {activeLineup.starters.map((player) => {
              const topPct = ROW_Y_PCT[player.row] ?? 50;
              const leftPct = 10 + player.col * 80;
              return (
                <View
                  key={player.number}
                  style={[
                    styles.playerNode,
                    {
                      top: `${topPct}%`,
                      left: `${leftPct}%`,
                    },
                  ]}
                >
                  <View style={styles.jerseyWrap}>
                    <View
                      style={[
                        styles.jerseyCircle,
                        {
                          backgroundColor: activeTeam.primaryColor,
                          borderColor: activeTeam.secondaryColor,
                        },
                      ]}
                    >
                      <Text style={[styles.jerseyNum, TabularNumStyle]}>{player.number}</Text>
                    </View>
                    {/* Rating Pill */}
                    <View
                      style={[
                        styles.ratingPill,
                        { backgroundColor: getRatingColor(player.rating) },
                      ]}
                    >
                      <Text style={[styles.ratingText, TabularNumStyle]}>
                        {player.rating.toFixed(1)}
                      </Text>
                    </View>
                    {player.hasGoal && <Text style={styles.goalIcon}>⚽</Text>}
                    {player.hasYellow && <View style={styles.yellowDot} />}
                  </View>
                  <View style={styles.nameTag}>
                    <Text style={styles.playerName} numberOfLines={1}>
                      {player.isCaptain ? '(K) ' : ''}
                      {player.name}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>

          {/* Coach & Bench */}
          <View style={styles.metaCard}>
            <View style={styles.coachRow}>
              <Text style={styles.metaLabel}>Teknik Direktör</Text>
              <Text style={styles.metaVal}>{activeLineup.coach}</Text>
            </View>
            <Text style={[styles.metaLabel, { marginTop: 12, marginBottom: 8 }]}>Yedekler</Text>
            <View style={styles.benchGrid}>
              {activeLineup.bench.map((b) => (
                <View key={b.number} style={styles.benchChip}>
                  <Text style={[styles.benchNum, TabularNumStyle]}>{b.number}</Text>
                  <Text style={styles.benchName} numberOfLines={1}>
                    {b.name}
                  </Text>
                  <Text style={styles.benchPos}>{b.position}</Text>
                </View>
              ))}
            </View>
          </View>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 12,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: Colors.bgCardPressed,
  },
  segText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  segTextActive: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  pitchContainer: {
    width: '100%',
    height: 410,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    position: 'relative',
  },
  playerNode: {
    position: 'absolute',
    width: 74,
    marginLeft: -37,
    marginTop: -24,
    alignItems: 'center',
  },
  jerseyWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jerseyCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  jerseyNum: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '900',
  },
  ratingPill: {
    position: 'absolute',
    right: -12,
    top: -6,
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 6,
  },
  ratingText: {
    color: '#04130C',
    fontSize: 9,
    fontWeight: '900',
  },
  goalIcon: {
    position: 'absolute',
    left: -10,
    top: -6,
    fontSize: 11,
  },
  yellowDot: {
    position: 'absolute',
    left: -6,
    bottom: -2,
    width: 7,
    height: 10,
    borderRadius: 1.5,
    backgroundColor: '#FACC15',
  },
  nameTag: {
    marginTop: 3,
    backgroundColor: 'rgba(8, 12, 20, 0.78)',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  metaCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  coachRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  metaVal: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  benchGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  benchChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.sm,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  benchNum: {
    color: Colors.accentBright,
    fontSize: 11,
    fontWeight: '800',
  },
  benchName: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '600',
    maxWidth: 110,
  },
  benchPos: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 24,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: 6,
  },
  emptySub: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
  },
});
