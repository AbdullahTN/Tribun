import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Line, Rect } from 'react-native-svg';
import { MackolikPalette, TabularNum } from '../theme/mackolikTheme';
import { LineupPlayer, TeamInfo, TeamLineup } from '../types/sports';

interface PitchLineupProps {
  home: TeamInfo;
  away: TeamInfo;
  homeLineup?: TeamLineup;
  awayLineup?: TeamLineup;
  theme: MackolikPalette;
}

/**
 * Distributes 11 real starters onto the 2D pitch using the official formation string
 * (e.g. "4-2-3-1", "4-3-3", "3-5-2", "4-4-2").
 */
function layoutPlayersByFormation(starters: LineupPlayer[], formation: string) {
  const counts = formation
    .split('-')
    .map((n) => parseInt(n.trim(), 10))
    .filter((n) => Number.isFinite(n) && n > 0);

  // Always prepend 1 goalkeeper row
  const rows = [1, ...(counts.length > 0 ? counts : [4, 4, 2])];
  const totalRows = rows.length;

  const positioned: { player: LineupPlayer; topPct: number; leftPct: number }[] = [];
  let cursor = 0;

  rows.forEach((rowCount, rowIdx) => {
    // GK at bottom (89%), forwards near top (12%)
    const topPct = totalRows <= 1 ? 50 : 89 - (rowIdx / (totalRows - 1)) * 76;
    for (let i = 0; i < rowCount && cursor < starters.length; i++) {
      const player = starters[cursor++];
      const leftPct = rowCount === 1 ? 50 : 12 + (i / (rowCount - 1)) * 76;
      positioned.push({ player, topPct, leftPct });
    }
  });

  // Safety: place any extra starters if formation didn't sum to starters.length
  while (cursor < starters.length) {
    positioned.push({ player: starters[cursor++], topPct: 50, leftPct: 50 });
  }

  return positioned;
}

export function PitchLineup({ home, away, homeLineup, awayLineup, theme }: PitchLineupProps) {
  const [side, setSide] = useState<'home' | 'away'>('home');
  const activeTeam = side === 'home' ? home : away;
  const activeLineup = side === 'home' ? homeLineup : awayLineup;

  const nodes = useMemo(() => {
    if (!activeLineup || activeLineup.starters.length === 0) return [];
    return layoutPlayersByFormation(activeLineup.starters, activeLineup.formation);
  }, [activeLineup]);

  if (!homeLineup && !awayLineup) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          İlk 11 henüz açıklanmadı
        </Text>
        <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
          Resmi ilk 11 kadroları maç başlamadan yaklaşık 1 saat önce canlı API’den otomatik düşer.
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      {/* Team Switcher */}
      <View
        style={[
          styles.segmented,
          { backgroundColor: theme.surface, borderColor: theme.border },
        ]}
      >
        <Pressable
          onPress={() => setSide('home')}
          style={[styles.segBtn, side === 'home' && { backgroundColor: theme.headerBg }]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.segText,
              { color: side === 'home' ? '#FFFFFF' : theme.textSecondary },
            ]}
          >
            {home.name} {homeLineup ? `(${homeLineup.formation})` : ''}
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSide('away')}
          style={[styles.segBtn, side === 'away' && { backgroundColor: theme.headerBg }]}
        >
          <Text
            numberOfLines={1}
            style={[
              styles.segText,
              { color: side === 'away' ? '#FFFFFF' : theme.textSecondary },
            ]}
          >
            {away.name} {awayLineup ? `(${awayLineup.formation})` : ''}
          </Text>
        </Pressable>
      </View>

      {activeLineup && (
        <>
          {/* 2D Football Pitch */}
          <View style={styles.pitchContainer}>
            <Svg width="100%" height="100%" viewBox="0 0 320 420" style={StyleSheet.absoluteFill}>
              {[0, 1, 2, 3, 4, 5, 6].map((i) => (
                <Rect
                  key={i}
                  x="0"
                  y={i * 60}
                  width="320"
                  height="60"
                  fill={i % 2 === 0 ? '#116530' : '#16793B'}
                />
              ))}
              <Rect x="12" y="12" width="296" height="396" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Line x1="12" y1="210" x2="308" y2="210" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Circle cx="160" cy="210" r="38" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Circle cx="160" cy="210" r="3" fill="rgba(255,255,255,0.6)" />
              <Rect x="72" y="12" width="176" height="58" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="115" y="12" width="90" height="22" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="72" y="350" width="176" height="58" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="115" y="386" width="90" height="22" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
            </Svg>

            {nodes.map(({ player, topPct, leftPct }) => (
              <View
                key={player.id}
                style={[styles.playerNode, { top: `${topPct}%`, left: `${leftPct}%` }]}
              >
                <View style={styles.jerseyWrap}>
                  <View
                    style={[
                      styles.jerseyCircle,
                      {
                        backgroundColor: activeTeam.primaryColor || '#0B2239',
                        borderColor: '#FFFFFF',
                      },
                    ]}
                  >
                    <Text style={[styles.jerseyNum, TabularNum]}>{player.number}</Text>
                  </View>
                  {player.hasGoal && <Text style={styles.goalIcon}>⚽</Text>}
                  {player.hasYellow && <View style={styles.yellowDot} />}
                  {player.hasRed && <View style={styles.redDot} />}
                </View>
                <View style={styles.nameTag}>
                  <Text style={styles.playerName} numberOfLines={1}>
                    {player.name}
                  </Text>
                </View>
              </View>
            ))}
          </View>

          {/* Bench & Full Starting List */}
          {activeLineup.bench.length > 0 && (
            <View
              style={[
                styles.benchCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
            >
              <Text style={[styles.benchTitle, { color: theme.textPrimary }]}>
                Yedek Kulübesi ({activeLineup.bench.length})
              </Text>
              {activeLineup.bench.map((b) => (
                <View
                  key={b.id}
                  style={[styles.benchRow, { borderTopColor: theme.border }]}
                >
                  <Text style={[styles.benchNum, { color: theme.green }, TabularNum]}>
                    {b.number}
                  </Text>
                  <Text style={[styles.benchName, { color: theme.textPrimary }]}>
                    {b.name}
                  </Text>
                  <View style={styles.benchRight}>
                    {b.subbedIn && <Text style={styles.subBadge}>🔼 Girdi</Text>}
                    {b.hasGoal && <Text>⚽</Text>}
                    {b.hasYellow && <Text>🟨</Text>}
                    <Text style={[styles.benchPos, { color: theme.textMuted }]}>{b.position}</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: 10,
  },
  segmented: {
    flexDirection: 'row',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 6,
    borderRadius: 6,
    alignItems: 'center',
  },
  segText: {
    fontSize: 12,
    fontWeight: '800',
  },
  pitchContainer: {
    width: '100%',
    height: 410,
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  playerNode: {
    position: 'absolute',
    width: 78,
    marginLeft: -39,
    marginTop: -22,
    alignItems: 'center',
  },
  jerseyWrap: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  jerseyCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  jerseyNum: {
    color: '#FFFFFF',
    fontSize: 11.5,
    fontWeight: '900',
  },
  goalIcon: {
    position: 'absolute',
    right: -10,
    top: -6,
    fontSize: 11,
  },
  yellowDot: {
    position: 'absolute',
    left: -7,
    top: -2,
    width: 7,
    height: 10,
    borderRadius: 1,
    backgroundColor: '#FACC15',
  },
  redDot: {
    position: 'absolute',
    left: -7,
    bottom: -2,
    width: 7,
    height: 10,
    borderRadius: 1,
    backgroundColor: '#EF4444',
  },
  nameTag: {
    marginTop: 2,
    backgroundColor: 'rgba(8, 20, 34, 0.82)',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 4,
  },
  playerName: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontWeight: '700',
  },
  benchCard: {
    borderRadius: 10,
    borderWidth: 1,
    overflow: 'hidden',
  },
  benchTitle: {
    fontSize: 13,
    fontWeight: '800',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  benchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  benchNum: {
    width: 26,
    fontSize: 12,
    fontWeight: '800',
  },
  benchName: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
  },
  benchRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  subBadge: {
    fontSize: 10.5,
    fontWeight: '700',
    color: '#00A859',
  },
  benchPos: {
    fontSize: 11,
    fontWeight: '700',
    width: 26,
    textAlign: 'right',
  },
  emptyCard: {
    borderRadius: 10,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 4,
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
  },
});
