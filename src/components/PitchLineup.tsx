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

interface PositionedPlayer {
  player: LineupPlayer;
  row: number; // 0 = GK, 1 = DEF, 2 = DM/CM, 3 = AM/W, 4 = FWD
  lane: number; // -2 (far left) .. +2 (far right)
  topPct: number;
  leftPct: number;
}

function classifyByPosition(posRaw: string): { row: number; lane: number } {
  const p = posRaw.toUpperCase().trim();
  // Goalkeeper
  if (p === 'G' || p === 'GK') return { row: 0, lane: 0 };

  // Defenders
  if (p === 'LB' || p === 'LWB' || p === 'WB-L' || p === 'D-L') return { row: 1, lane: -2 };
  if (p === 'CD-L' || p === 'LCB') return { row: 1, lane: -0.7 };
  if (p === 'CD' || p === 'CB' || p === 'D' || p === 'SW') return { row: 1, lane: 0 };
  if (p === 'CD-R' || p === 'RCB') return { row: 1, lane: 0.7 };
  if (p === 'RB' || p === 'RWB' || p === 'WB-R' || p === 'D-R') return { row: 1, lane: 2 };

  // Defensive / Central Midfielders
  if (p === 'DM-L' || p === 'CDM-L') return { row: 2, lane: -1 };
  if (p === 'DM' || p === 'CDM') return { row: 2, lane: 0 };
  if (p === 'DM-R' || p === 'CDM-R') return { row: 2, lane: 1 };
  if (p === 'LM' || p === 'M-L' || p === 'CM-L') return { row: 2, lane: -1.6 };
  if (p === 'CM' || p === 'M') return { row: 2, lane: 0 };
  if (p === 'RM' || p === 'M-R' || p === 'CM-R') return { row: 2, lane: 1.6 };

  // Attacking Midfielders & Wingers
  if (p === 'AM-L' || p === 'LW' || p === 'LF') return { row: 3, lane: -1.8 };
  if (p === 'AM' || p === 'CAM') return { row: 3, lane: 0 };
  if (p === 'AM-R' || p === 'RW' || p === 'RF') return { row: 3, lane: 1.8 };

  // Forwards / Strikers
  if (p === 'F-L' || p === 'ST-L') return { row: 4, lane: -1 };
  if (p === 'F-R' || p === 'ST-R') return { row: 4, lane: 1 };
  if (p === 'F' || p === 'ST' || p === 'CF' || p === 'FW') return { row: 4, lane: 0 };

  return { row: 2, lane: 0 };
}

/**
 * Computes non-overlapping tactical coordinates using:
 * 1) Exact API-Football `grid` ("row:col") when provided
 * 2) Exact role-based classification (`position`) grouped into tactical lines and sorted left-to-right
 * Supports both single-team vertical pitch (bottom-to-top) and full-field half (top-to-bottom or bottom-to-top).
 */
function layoutTeam(
  starters: LineupPlayer[],
  direction: 'up' | 'down',
  yStartPct: number,
  yEndPct: number
): PositionedPlayer[] {
  if (starters.length === 0) return [];

  // Check if API-Football grid coordinates exist on majority of starters
  const withGrid = starters.filter((s) => s.grid && /^\d+:\d+$/.test(s.grid));
  const rowMap = new Map<number, { player: LineupPlayer; lane: number }[]>();

  if (withGrid.length >= Math.min(8, starters.length)) {
    starters.forEach((p) => {
      if (p.grid && /^\d+:\d+$/.test(p.grid)) {
        const [r, c] = p.grid.split(':').map(Number);
        const list = rowMap.get(r) ?? [];
        list.push({ player: p, lane: c });
        rowMap.set(r, list);
      } else {
        const cls = classifyByPosition(p.position);
        const list = rowMap.get(cls.row + 1) ?? [];
        list.push({ player: p, lane: cls.lane });
        rowMap.set(cls.row + 1, list);
      }
    });
  } else {
    // Role-based tactical placement (accurate for ESPN & any formation: 4-2-3-1, 4-3-3, 3-5-2, 4-4-2...)
    starters.forEach((p) => {
      const cls = classifyByPosition(p.position);
      const list = rowMap.get(cls.row) ?? [];
      list.push({ player: p, lane: cls.lane });
      rowMap.set(cls.row, list);
    });
  }

  const sortedRowKeys = Array.from(rowMap.keys()).sort((a, b) => a - b);
  const totalRows = sortedRowKeys.length;
  const result: PositionedPlayer[] = [];

  sortedRowKeys.forEach((rowKey, idx) => {
    const items = (rowMap.get(rowKey) ?? []).sort((a, b) => a.lane - b.lane);
    const ratio = totalRows <= 1 ? 0.5 : idx / (totalRows - 1);
    const topPct =
      direction === 'up'
        ? yEndPct - ratio * (yEndPct - yStartPct)
        : yStartPct + ratio * (yEndPct - yStartPct);

    const count = items.length;
    items.forEach((it, i) => {
      // Spread players comfortably across pitch width with guaranteed non-overlapping margins
      const margin = count >= 5 ? 9 : count === 4 ? 12 : count === 3 ? 18 : count === 2 ? 28 : 50;
      const leftPct =
        count === 1 ? 50 : margin + (i / (count - 1)) * (100 - margin * 2);

      result.push({
        player: it.player,
        row: rowKey,
        lane: it.lane,
        topPct,
        leftPct: direction === 'down' ? 100 - leftPct : leftPct,
      });
    });
  });

  return result;
}

function shortSurname(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length <= 1) return fullName;
  // Keep "E. Martínez" or last word if long
  if (parts[0].endsWith('.') && parts.length === 2) return parts[1];
  return parts[parts.length - 1];
}

export function PitchLineup({ home, away, homeLineup, awayLineup, theme }: PitchLineupProps) {
  const [view, setView] = useState<'both' | 'home' | 'away'>('both');

  const bothHomeNodes = useMemo(
    () => (homeLineup ? layoutTeam(homeLineup.starters, 'down', 6, 44) : []),
    [homeLineup]
  );
  const bothAwayNodes = useMemo(
    () => (awayLineup ? layoutTeam(awayLineup.starters, 'up', 56, 94) : []),
    [awayLineup]
  );

  const singleLineup = view === 'home' ? homeLineup : awayLineup;
  const singleTeam = view === 'home' ? home : away;
  const singleNodes = useMemo(
    () => (singleLineup ? layoutTeam(singleLineup.starters, 'up', 10, 89) : []),
    [singleLineup]
  );

  if (!homeLineup && !awayLineup) {
    return (
      <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
          İlk 11 henüz açıklanmadı
        </Text>
        <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
          Resmi ilk 11 kadroları maçtan yaklaşık 1 saat önce canlı API’den otomatik olarak yerleşir.
        </Text>
      </View>
    );
  }

  const renderPlayerDot = (
    node: PositionedPlayer,
    team: TeamInfo,
    compact = false
  ) => {
    const circleSize = compact ? 26 : 32;
    return (
      <View
        key={`${team.id}-${node.player.id}`}
        style={[
          styles.playerNode,
          {
            top: `${node.topPct}%`,
            left: `${node.leftPct}%`,
            width: compact ? 68 : 80,
            marginLeft: compact ? -34 : -40,
            marginTop: compact ? -18 : -22,
          },
        ]}
      >
        <View style={styles.jerseyWrap}>
          <View
            style={[
              styles.jerseyCircle,
              {
                width: circleSize,
                height: circleSize,
                borderRadius: circleSize / 2,
                backgroundColor: team.primaryColor || '#0B2239',
                borderColor: '#FFFFFF',
              },
            ]}
          >
            <Text style={[styles.jerseyNum, { fontSize: compact ? 10 : 11.5 }, TabularNum]}>
              {node.player.number}
            </Text>
          </View>
          {node.player.hasGoal && <Text style={styles.goalIcon}>⚽</Text>}
          {node.player.hasYellow && <View style={styles.yellowDot} />}
          {node.player.hasRed && <View style={styles.redDot} />}
        </View>
        <View style={styles.nameTag}>
          <Text style={[styles.playerName, { fontSize: compact ? 8.5 : 9.5 }]} numberOfLines={1}>
            {shortSurname(node.player.name)}
          </Text>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.wrap}>
      {/* Mode Switcher: Tam Saha | Ev Sahibi | Deplasman */}
      <View style={[styles.segmented, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {[
          { key: 'both' as const, label: 'Tam Saha' },
          {
            key: 'home' as const,
            label: `${home.shortName} (${homeLineup?.formation ?? '-'})`,
          },
          {
            key: 'away' as const,
            label: `${away.shortName} (${awayLineup?.formation ?? '-'})`,
          },
        ].map((item) => {
          const active = view === item.key;
          return (
            <Pressable
              key={item.key}
              onPress={() => setView(item.key)}
              style={[styles.segBtn, active && { backgroundColor: theme.headerBg }]}
            >
              <Text
                numberOfLines={1}
                style={[styles.segText, { color: active ? '#FFFFFF' : theme.textSecondary }]}
              >
                {item.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Formation Banner for Full Pitch */}
      {view === 'both' && (
        <View style={[styles.formBar, { backgroundColor: theme.headerBg }]}>
          <Text style={styles.formBarText} numberOfLines={1}>
            {home.name} ({homeLineup?.formation ?? '-'})
          </Text>
          <Text style={styles.formBarVs}>DİZİLİŞ</Text>
          <Text style={[styles.formBarText, { textAlign: 'right' }]} numberOfLines={1}>
            {away.name} ({awayLineup?.formation ?? '-'})
          </Text>
        </View>
      )}

      {/* 2D Football Pitch */}
      <View style={[styles.pitchContainer, { height: view === 'both' ? 560 : 420 }]}>
        <Svg
          width="100%"
          height="100%"
          viewBox={view === 'both' ? '0 0 320 560' : '0 0 320 420'}
          preserveAspectRatio="none"
          style={StyleSheet.absoluteFill}
        >
          {(view === 'both' ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] : [0, 1, 2, 3, 4, 5, 6]).map((i) => (
            <Rect
              key={i}
              x="0"
              y={i * (view === 'both' ? 56 : 60)}
              width="320"
              height={view === 'both' ? 56 : 60}
              fill={i % 2 === 0 ? '#116B34' : '#167F3E'}
            />
          ))}
          {view === 'both' ? (
            <>
              <Rect x="10" y="10" width="300" height="540" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Line x1="10" y1="280" x2="310" y2="280" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
              <Circle cx="160" cy="280" r="40" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Circle cx="160" cy="280" r="3" fill="rgba(255,255,255,0.7)" />
              <Rect x="72" y="10" width="176" height="62" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="115" y="10" width="90" height="24" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="72" y="488" width="176" height="62" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="115" y="526" width="90" height="24" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
            </>
          ) : (
            <>
              <Rect x="12" y="12" width="296" height="396" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Line x1="12" y1="210" x2="308" y2="210" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Circle cx="160" cy="210" r="38" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="72" y="12" width="176" height="58" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
              <Rect x="72" y="350" width="176" height="58" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="2" />
            </>
          )}
        </Svg>

        {view === 'both' ? (
          <>
            {bothHomeNodes.map((n) => renderPlayerDot(n, home, true))}
            {bothAwayNodes.map((n) => renderPlayerDot(n, away, true))}
          </>
        ) : (
          singleNodes.map((n) => renderPlayerDot(n, singleTeam, false))
        )}
      </View>

      {/* Bench List */}
      {[
        ...(view === 'both' || view === 'home'
          ? [{ team: home, lineup: homeLineup }]
          : []),
        ...(view === 'both' || view === 'away'
          ? [{ team: away, lineup: awayLineup }]
          : []),
      ].map(({ team, lineup }) =>
        lineup && lineup.bench.length > 0 ? (
          <View
            key={team.id}
            style={[styles.benchCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={[styles.benchHead, { backgroundColor: theme.leagueBandBg }]}>
              <Text style={[styles.benchTitle, { color: theme.leagueBandText }]}>
                {team.name} · Yedekler ({lineup.bench.length})
              </Text>
              {lineup.coach ? (
                <Text style={{ color: theme.leagueBandSub, fontSize: 11, fontWeight: '700' }}>
                  T.D: {lineup.coach}
                </Text>
              ) : null}
            </View>
            {lineup.bench.map((b) => (
              <View key={b.id} style={[styles.benchRow, { borderTopColor: theme.border }]}>
                <Text style={[styles.benchNum, { color: theme.green }, TabularNum]}>
                  {b.number}
                </Text>
                <Text style={[styles.benchName, { color: theme.textPrimary }]}>{b.name}</Text>
                <View style={styles.benchRight}>
                  {b.subbedIn && <Text style={styles.subBadge}>🔼 Girdi</Text>}
                  {b.hasGoal && <Text>⚽</Text>}
                  {b.hasYellow && <Text>🟨</Text>}
                  <Text style={[styles.benchPos, { color: theme.textMuted }]}>{b.position}</Text>
                </View>
              </View>
            ))}
          </View>
        ) : null
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: 10 },
  segmented: { flexDirection: 'row', borderRadius: 8, padding: 3, borderWidth: 1 },
  segBtn: { flex: 1, paddingVertical: 8, paddingHorizontal: 4, borderRadius: 6, alignItems: 'center' },
  segText: { fontSize: 11.5, fontWeight: '800' },
  formBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  formBarText: { flex: 1, color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  formBarVs: { color: '#00D472', fontSize: 10, fontWeight: '900', marginHorizontal: 8 },
  pitchContainer: {
    width: '100%',
    borderRadius: 10,
    overflow: 'hidden',
    position: 'relative',
  },
  playerNode: { position: 'absolute', alignItems: 'center' },
  jerseyWrap: { position: 'relative', alignItems: 'center', justifyContent: 'center' },
  jerseyCircle: {
    borderWidth: 1.8,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.35,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  jerseyNum: { color: '#FFFFFF', fontWeight: '900' },
  goalIcon: { position: 'absolute', right: -9, top: -6, fontSize: 10 },
  yellowDot: {
    position: 'absolute',
    left: -6,
    top: -2,
    width: 6,
    height: 9,
    borderRadius: 1,
    backgroundColor: '#FACC15',
  },
  redDot: {
    position: 'absolute',
    left: -6,
    bottom: -2,
    width: 6,
    height: 9,
    borderRadius: 1,
    backgroundColor: '#EF4444',
  },
  nameTag: {
    marginTop: 2,
    backgroundColor: 'rgba(8, 20, 34, 0.86)',
    paddingHorizontal: 4,
    paddingVertical: 1,
    borderRadius: 4,
  },
  playerName: { color: '#FFFFFF', fontWeight: '700' },
  benchCard: { borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  benchHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  benchTitle: { fontSize: 12, fontWeight: '800' },
  benchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  benchNum: { width: 26, fontSize: 12, fontWeight: '800' },
  benchName: { flex: 1, fontSize: 12.5, fontWeight: '600' },
  benchRight: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  subBadge: { fontSize: 10.5, fontWeight: '700', color: '#00A859' },
  benchPos: { fontSize: 11, fontWeight: '700', width: 32, textAlign: 'right' },
  emptyCard: { borderRadius: 8, padding: 22, alignItems: 'center', borderWidth: 1 },
  emptyTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  emptySub: { fontSize: 12.5, textAlign: 'center' },
});
