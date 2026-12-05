import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TeamBadge } from '../../src/components/TeamBadge';
import { ALL_STANDINGS_LEAGUES } from '../../src/services/espnApi';
import {
  applyLiveMatchesToStandings,
  fetchStandingsUnified,
  mapLeagueSlugToEspn,
} from '../../src/services/sportsProvider';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';
import { StandingsRow } from '../../src/types/sports';

export default function LiglerScreen() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ league?: string }>();
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const apiConfig = useTribunStore((s) => s.apiConfig);
  const liveMatches = useTribunStore((s) => s.matches);

  const [selectedSlug, setSelectedSlug] = useState(ALL_STANDINGS_LEAGUES[0].slug);

  useEffect(() => {
    if (!params.league) return;
    const mapped = mapLeagueSlugToEspn(params.league) ?? params.league;
    if (ALL_STANDINGS_LEAGUES.some((l) => l.slug === mapped)) {
      setSelectedSlug(mapped);
    }
  }, [params.league]);

  const activeLeague =
    ALL_STANDINGS_LEAGUES.find((l) => l.slug === selectedSlug) ?? ALL_STANDINGS_LEAGUES[0];
  const isBasketball = activeLeague.sport === 'basketball';

  const { data, isLoading, isRefetching, error, refetch } = useQuery({
    queryKey: ['standings', selectedSlug, apiConfig.provider],
    queryFn: () => fetchStandingsUnified(selectedSlug, apiConfig),
    refetchInterval: 30_000,
  });

  const liveGroups = useMemo(
    () =>
      (data?.groups ?? []).map((g) => ({
        name: g.name,
        rows: applyLiveMatchesToStandings(g.rows, liveMatches),
      })),
    [data?.groups, liveMatches]
  );

  const getZoneColor = (zone?: StandingsRow['zone']) => {
    if (zone === 'ucl' || zone === 'playoff') return theme.green;
    if (zone === 'uel') return theme.blue;
    if (zone === 'conf') return theme.orange;
    if (zone === 'relegation') return theme.red;
    return 'transparent';
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>Canlı Puan Durumu</Text>
            <Text style={[styles.headerSub, { color: theme.headerMuted }]}>
              {activeLeague.flag} {activeLeague.name} · {data?.seasonName || 'Canlı Tablo'}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              refetch();
            }}
            style={[styles.refreshBtn, { backgroundColor: theme.headerSurface }]}
          >
            <Ionicons name="refresh" size={17} color="#FFFFFF" />
          </Pressable>
        </View>
      </View>

      <View style={[styles.pillsWrap, { backgroundColor: theme.surface, borderBottomColor: theme.border }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.pillsContent}
        >
          {ALL_STANDINGS_LEAGUES.map((lg) => {
            const active = lg.slug === selectedSlug;
            return (
              <Pressable
                key={lg.slug}
                onPress={() => setSelectedSlug(lg.slug)}
                style={[
                  styles.pill,
                  {
                    backgroundColor: active ? theme.headerBg : theme.surfaceAlt,
                    borderColor: active ? theme.headerBg : theme.borderStrong,
                  },
                ]}
              >
                <Text style={{ fontSize: 13 }}>{lg.flag}</Text>
                <Text style={[styles.pillText, { color: active ? '#FFFFFF' : theme.textSecondary }]}>
                  {lg.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefetching}
            onRefresh={() => {
              refetch();
            }}
            tintColor={theme.green}
          />
        }
      >
        {isLoading ? (
          <View style={styles.centerState}>
            <ActivityIndicator size="large" color={theme.green} />
            <Text style={{ color: theme.textSecondary, fontSize: 12.5 }}>
              Canlı puan durumu çekiliyor...
            </Text>
          </View>
        ) : error ? (
          <View style={[styles.errorCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="cloud-offline-outline" size={30} color={theme.red} />
            <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>
              Puan durumu yüklenemedi
            </Text>
            <Pressable
              onPress={() => {
                refetch();
              }}
              style={[styles.retryBtn, { backgroundColor: theme.headerBg }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '800', fontSize: 12.5 }}>Tekrar Dene</Text>
            </Pressable>
          </View>
        ) : (
          liveGroups.map((group) => (
            <View
              key={group.name}
              style={[styles.tableCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              {liveGroups.length > 1 && (
                <View style={[styles.groupTitleBar, { backgroundColor: theme.headerBg }]}>
                  <Text style={styles.groupTitleText}>{group.name}</Text>
                </View>
              )}

              <View style={[styles.tableHead, { backgroundColor: theme.leagueBandBg }]}>
                <Text style={[styles.th, { width: 28, textAlign: 'center', color: theme.leagueBandSub }]}>#</Text>
                <Text style={[styles.th, { flex: 1, color: theme.leagueBandSub }]}>Takım</Text>
                <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>O</Text>
                <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>G</Text>
                {!isBasketball && (
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>B</Text>
                )}
                <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>M</Text>
                <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>AV</Text>
                <Text style={[styles.th, styles.ptsCol, { color: theme.leagueBandText }]}>P</Text>
              </View>

              {group.rows.map((row) => (
                <View
                  key={`${group.name}-${row.team.id}`}
                  style={[
                    styles.tableRow,
                    {
                      borderTopColor: theme.border,
                      backgroundColor: row.isLivePlaying ? theme.greenSoft : 'transparent',
                    },
                  ]}
                >
                  <View style={[styles.zoneBar, { backgroundColor: getZoneColor(row.zone) }]} />
                  <Text style={[styles.rankCell, { color: theme.textSecondary }, TabularNum]}>
                    {row.rank}
                  </Text>
                  <View style={styles.teamCell}>
                    <TeamBadge team={row.team} size={20} />
                    <Text numberOfLines={1} style={[styles.teamName, { color: theme.textPrimary }]}>
                      {row.team.name}
                    </Text>
                    {row.isLivePlaying && (
                      <View style={[styles.liveBadge, { backgroundColor: theme.red }]}>
                        <Text style={styles.liveBadgeText}>CANLI</Text>
                      </View>
                    )}
                  </View>
                  <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>
                    {row.played}
                  </Text>
                  <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>
                    {row.won}
                  </Text>
                  {!isBasketball && (
                    <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>
                      {row.drawn}
                    </Text>
                  )}
                  <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>
                    {row.lost}
                  </Text>
                  <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>
                    {row.gd}
                  </Text>
                  <Text style={[styles.ptsCell, { color: theme.textPrimary }, TabularNum]}>
                    {row.points}
                  </Text>
                </View>
              ))}
            </View>
          ))
        )}

        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.dot, { backgroundColor: theme.green }]} />
            <Text style={[styles.legendText, { color: theme.textSecondary }]}>
              {isBasketball ? 'Play-Off' : 'Şampiyonlar Ligi'}
            </Text>
          </View>
          {!isBasketball && (
            <>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: theme.blue }]} />
                <Text style={[styles.legendText, { color: theme.textSecondary }]}>Avrupa Ligi</Text>
              </View>
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: theme.red }]} />
                <Text style={[styles.legendText, { color: theme.textSecondary }]}>Düşme Hattı</Text>
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 14, paddingBottom: 12 },
  headerRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  headerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 11.5, fontWeight: '700', marginTop: 2 },
  refreshBtn: {
    width: 34,
    height: 34,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pillsWrap: { borderBottomWidth: StyleSheet.hairlineWidth },
  pillsContent: { paddingHorizontal: 10, paddingVertical: 8, gap: 7 },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 1,
  },
  pillText: { fontSize: 11.5, fontWeight: '800' },
  scrollContent: { padding: 10, paddingBottom: 90, gap: 12 },
  centerState: { paddingVertical: 60, alignItems: 'center', gap: 10 },
  errorCard: { borderRadius: 10, borderWidth: 1, padding: 24, alignItems: 'center', gap: 10 },
  retryBtn: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8 },
  tableCard: { borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  groupTitleBar: { paddingHorizontal: 10, paddingVertical: 7 },
  groupTitleText: { color: '#FFFFFF', fontSize: 12, fontWeight: '800' },
  tableHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingRight: 8 },
  th: { fontSize: 11, fontWeight: '800' },
  numCol: { width: 27, textAlign: 'center' },
  ptsCol: { width: 32, textAlign: 'center' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8.5,
    paddingRight: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  zoneBar: { width: 3.5, height: 22, borderTopRightRadius: 2, borderBottomRightRadius: 2 },
  rankCell: { width: 24, textAlign: 'center', fontSize: 11.5, fontWeight: '800' },
  teamCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 7, paddingRight: 4 },
  teamName: { fontSize: 12.5, fontWeight: '700', flexShrink: 1 },
  liveBadge: { paddingHorizontal: 4, paddingVertical: 1, borderRadius: 3 },
  liveBadgeText: { color: '#FFFFFF', fontSize: 8.5, fontWeight: '900' },
  numCell: { width: 27, textAlign: 'center', fontSize: 11.5, fontWeight: '600' },
  ptsCell: { width: 32, textAlign: 'center', fontSize: 13, fontWeight: '900' },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 14, paddingHorizontal: 4 },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  legendText: { fontSize: 11.5, fontWeight: '600' },
});
