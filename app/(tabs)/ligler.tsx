import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TeamBadge } from '../../src/components/TeamBadge';
import { LEAGUE_TABLES } from '../../src/data/seedData';
import { Colors, Radius, TabularNumStyle } from '../../src/theme/tokens';
import { StandingsRow } from '../../src/types/sports';

function getZoneColor(zone?: StandingsRow['zone']) {
  if (zone === 'ucl' || zone === 'playoff') return Colors.accent;
  if (zone === 'uel') return Colors.blue;
  if (zone === 'relegation') return Colors.live;
  return 'transparent';
}

export default function LiglerScreen() {
  const insets = useSafeAreaInsets();
  const [selectedLeagueId, setSelectedLeagueId] = useState(LEAGUE_TABLES[0].id);
  const [viewMode, setViewMode] = useState<'table' | 'scorers'>('table');

  const league = LEAGUE_TABLES.find((l) => l.id === selectedLeagueId) ?? LEAGUE_TABLES[0];
  const isBasketball = league.sport === 'basketball';

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Ligler & Puan Durumu</Text>
        <Text style={styles.subtitle}>{league.season} Sezonu Canlı Sıralama</Text>
      </View>

      {/* League Selector */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ maxHeight: 46 }}
        contentContainerStyle={styles.leaguePills}
      >
        {LEAGUE_TABLES.map((l) => {
          const active = l.id === league.id;
          return (
            <Pressable
              key={l.id}
              onPress={() => setSelectedLeagueId(l.id)}
              style={[styles.leaguePill, active && styles.leaguePillActive]}
            >
              <Text style={styles.leaguePillFlag}>{l.flag}</Text>
              <Text style={[styles.leaguePillText, active && styles.leaguePillTextActive]}>
                {l.name}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {/* Table vs Top Scorers */}
      <View style={styles.segmented}>
        <Pressable
          onPress={() => setViewMode('table')}
          style={[styles.segBtn, viewMode === 'table' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, viewMode === 'table' && styles.segTextActive]}>
            Puan Durumu
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('scorers')}
          style={[styles.segBtn, viewMode === 'scorers' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, viewMode === 'scorers' && styles.segTextActive]}>
            {isBasketball ? 'Sayı Krallığı' : 'Gol Krallığı'}
          </Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {viewMode === 'table' ? (
          <>
            <View style={styles.tableCard}>
              {/* Header Row */}
              <View style={styles.tableHeader}>
                <Text style={[styles.th, { width: 28, textAlign: 'center' }]}>#</Text>
                <Text style={[styles.th, { flex: 1 }]}>Takım</Text>
                <Text style={[styles.th, styles.numCol]}>O</Text>
                <Text style={[styles.th, styles.numCol]}>G</Text>
                {!isBasketball && <Text style={[styles.th, styles.numCol]}>B</Text>}
                <Text style={[styles.th, styles.numCol]}>M</Text>
                <Text style={[styles.th, styles.numCol]}>AV</Text>
                <Text style={[styles.th, styles.ptsCol]}>P</Text>
              </View>

              {league.rows.map((row) => {
                const av = row.gf - row.ga;
                return (
                  <View key={row.team.id} style={styles.tableRow}>
                    <View
                      style={[
                        styles.zoneBar,
                        { backgroundColor: getZoneColor(row.zone) },
                      ]}
                    />
                    <Text style={[styles.rankCell, TabularNumStyle]}>{row.rank}</Text>
                    <View style={styles.teamCell}>
                      <TeamBadge team={row.team} size={22} />
                      <Text style={styles.teamCellName} numberOfLines={1}>
                        {row.team.name}
                      </Text>
                    </View>
                    <Text style={[styles.numCell, TabularNumStyle]}>{row.played}</Text>
                    <Text style={[styles.numCell, TabularNumStyle]}>{row.won}</Text>
                    {!isBasketball && (
                      <Text style={[styles.numCell, TabularNumStyle]}>{row.drawn}</Text>
                    )}
                    <Text style={[styles.numCell, TabularNumStyle]}>{row.lost}</Text>
                    <Text
                      style={[
                        styles.numCell,
                        av > 0 && { color: Colors.accentBright },
                        av < 0 && { color: Colors.live },
                        TabularNumStyle,
                      ]}
                    >
                      {av > 0 ? `+${av}` : av}
                    </Text>
                    <Text style={[styles.ptsCell, TabularNumStyle]}>{row.points}</Text>
                  </View>
                );
              })}
            </View>

            {/* Zone Legend */}
            <View style={styles.legendRow}>
              <View style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: Colors.accent }]} />
                <Text style={styles.legendText}>
                  {isBasketball ? 'Play-Off' : 'Şampiyonlar Ligi'}
                </Text>
              </View>
              {!isBasketball && (
                <>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Colors.blue }]} />
                    <Text style={styles.legendText}>Avrupa Kupaları</Text>
                  </View>
                  <View style={styles.legendItem}>
                    <View style={[styles.legendDot, { backgroundColor: Colors.live }]} />
                    <Text style={styles.legendText}>Düşme Hattı</Text>
                  </View>
                </>
              )}
            </View>
          </>
        ) : (
          <View style={styles.tableCard}>
            <View style={styles.tableHeader}>
              <Text style={[styles.th, { width: 32, textAlign: 'center' }]}>#</Text>
              <Text style={[styles.th, { flex: 1 }]}>Oyuncu</Text>
              <Text style={[styles.th, { width: 52, textAlign: 'center' }]}>
                {isBasketball ? 'Ort.' : 'Gol'}
              </Text>
              <Text style={[styles.th, { width: 52, textAlign: 'center' }]}>
                {isBasketball ? 'Rib/As' : 'Asist'}
              </Text>
            </View>
            {league.topScorers.map((sc) => (
              <View key={sc.player} style={styles.scorerRow}>
                <Text style={[styles.rankCell, TabularNumStyle]}>{sc.rank}</Text>
                <TeamBadge team={sc.team} size={26} />
                <View style={{ flex: 1, marginLeft: 10 }}>
                  <Text style={styles.scorerName}>{sc.player}</Text>
                  <Text style={styles.scorerTeam}>{sc.team.name}</Text>
                </View>
                <Text style={[styles.scorerVal, TabularNumStyle]}>{sc.value}</Text>
                <Text style={[styles.scorerSec, TabularNumStyle]}>{sc.secondaryValue}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 10,
  },
  title: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  subtitle: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  leaguePills: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
  },
  leaguePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  leaguePillActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  leaguePillFlag: {
    fontSize: 14,
  },
  leaguePillText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  leaguePillTextActive: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  segmented: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginTop: 10,
    marginBottom: 10,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    padding: 3,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  segBtn: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: Radius.sm,
    alignItems: 'center',
  },
  segBtnActive: {
    backgroundColor: Colors.bgCardPressed,
  },
  segText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  segTextActive: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
    gap: 12,
  },
  tableCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tableHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 10,
    backgroundColor: Colors.bgElevated,
  },
  th: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '800',
  },
  numCol: {
    width: 28,
    textAlign: 'center',
  },
  ptsCol: {
    width: 34,
    textAlign: 'center',
    color: Colors.textPrimary,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingRight: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
    position: 'relative',
  },
  zoneBar: {
    width: 3.5,
    height: '70%',
    borderTopRightRadius: 3,
    borderBottomRightRadius: 3,
    marginRight: 4,
  },
  rankCell: {
    width: 24,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  teamCell: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingRight: 6,
  },
  teamCellName: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  numCell: {
    width: 28,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  ptsCell: {
    width: 34,
    textAlign: 'center',
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '900',
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '600',
  },
  scorerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 11,
    paddingHorizontal: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  scorerName: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
  },
  scorerTeam: {
    color: Colors.textMuted,
    fontSize: 11.5,
  },
  scorerVal: {
    width: 52,
    textAlign: 'center',
    color: Colors.accentBright,
    fontSize: 15,
    fontWeight: '900',
  },
  scorerSec: {
    width: 52,
    textAlign: 'center',
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
});
