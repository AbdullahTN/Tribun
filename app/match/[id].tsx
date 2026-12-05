import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { PitchLineup } from '../../src/components/PitchLineup';
import { TeamBadge } from '../../src/components/TeamBadge';
import { fetchMatchDetailUnified } from '../../src/services/sportsProvider';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';
import { MatchEvent } from '../../src/types/sports';

type DetailTab = 'detay' | 'istatistik' | 'kadro' | 'puan' | 'iddaa' | 'forum';

const TABS: { key: DetailTab; label: string }[] = [
  { key: 'detay', label: 'Detay' },
  { key: 'istatistik', label: 'İstatistik' },
  { key: 'kadro', label: 'Kadro' },
  { key: 'puan', label: 'Puan Durumu' },
  { key: 'iddaa', label: 'İddaa' },
  { key: 'forum', label: 'Forum' },
];

function getEventIcon(type: MatchEvent['type']) {
  switch (type) {
    case 'goal':
      return '⚽';
    case 'penalty':
      return '⚽ (P)';
    case 'own_goal':
      return '⚽ (KK)';
    case 'yellow':
      return '🟨';
    case 'red':
      return '🟥';
    case 'sub':
      return '🔄';
    default:
      return '•';
  }
}

export default function MackolikMatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);
  const apiConfig = useTribunStore((s) => s.apiConfig);

  const match = useTribunStore(
    (s) => s.matches.find((m) => m.id === id) ?? s.matchCache[String(id)]
  );
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const favoriteTeams = useTribunStore((s) => s.favoriteTeams);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const toggleFavoriteTeam = useTribunStore((s) => s.toggleFavoriteTeam);
  const couponSlip = useTribunStore((s) => s.couponSlip);
  const toggleCouponPick = useTribunStore((s) => s.toggleCouponPick);
  const chatMessages = useTribunStore((s) => s.chatMessages);
  const addChatMessage = useTribunStore((s) => s.addChatMessage);
  const toggleChatLike = useTribunStore((s) => s.toggleChatLike);
  const predictions = useTribunStore((s) => s.predictions);
  const submitPrediction = useTribunStore((s) => s.submitPrediction);

  const [activeTab, setActiveTab] = useState<DetailTab>('detay');
  const [chatText, setChatText] = useState('');
  const [teamTag, setTeamTag] = useState<string | undefined>(undefined);
  const [predHome, setPredHome] = useState(1);
  const [predAway, setPredAway] = useState(1);

  const {
    data: detail,
    isLoading,
    refetch,
  } = useQuery({
    queryKey: ['match-detail', match?.leagueSlug, match?.id, apiConfig.provider],
    queryFn: () => fetchMatchDetailUnified(match!.leagueSlug, match!.id, match!.home.id, apiConfig),
    enabled: Boolean(match && match.sport !== 'tennis'),
    refetchInterval: match?.status === 'LIVE' ? 20_000 : false,
  });

  const matchMessages = useMemo(
    () => chatMessages.filter((c) => c.matchId === id),
    [chatMessages, id]
  );

  if (!match) {
    return (
      <View style={[styles.fallback, { backgroundColor: theme.bg, paddingTop: insets.top }]}>
        <Text style={{ color: theme.textPrimary, fontSize: 15, fontWeight: '800' }}>
          Maç bilgisi bulunamadı.
        </Text>
        <Pressable
          onPress={() => router.back()}
          style={[styles.backBtnFallback, { backgroundColor: theme.headerBg }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Geri Dön</Text>
        </Pressable>
      </View>
    );
  }

  const isFav = favoriteMatchIds.includes(match.id);
  const isHomeFollowed = favoriteTeams.some((t) => t.id === match.home.id);
  const isAwayFollowed = favoriteTeams.some((t) => t.id === match.away.id);
  const isLive = match.status === 'LIVE';
  const effectiveOdds = detail?.odds ?? match.odds;
  const myPred = predictions[match.id];

  const isOddSelected = (market: string, sel: string) =>
    couponSlip.some(
      (p) => p.matchId === match.id && p.marketLabel === market && p.selection === sel
    );

  const pickOdd = (marketLabel: string, selection: string, odd?: number) => {
    if (!odd) return;
    toggleCouponPick({
      matchId: match.id,
      matchLabel: `${match.home.name} - ${match.away.name}`,
      sport: match.sport,
      marketLabel,
      selection,
      odd,
    });
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: theme.bg }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Classic Maçkolik Navy Match Header */}
      <View style={[styles.hero, { backgroundColor: theme.headerBg, paddingTop: insets.top + 6 }]}>
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.navIconBtn}>
            <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
          </Pressable>
          <View style={styles.navCenter}>
            <Text style={styles.navLeague} numberOfLines={1}>
              {match.leagueFlag} {match.leagueName}
            </Text>
            {(detail?.venue || match.venue) && (
              <Text style={styles.navVenue} numberOfLines={1}>
                {detail?.venue || match.venue}
                {detail?.referee ? ` · Hakem: ${detail.referee}` : ''}
              </Text>
            )}
          </View>
          <Pressable onPress={() => toggleFavoriteMatch(match)} style={styles.navIconBtn}>
            <Ionicons
              name={isFav ? 'star' : 'star-outline'}
              size={20}
              color={isFav ? theme.yellow : '#FFFFFF'}
            />
          </Pressable>
        </View>

        {/* Scoreboard */}
        <View style={styles.scoreboard}>
          <Pressable
            onPress={() => toggleFavoriteTeam(match.home)}
            style={styles.sbTeam}
          >
            <TeamBadge team={match.home} size={46} />
            <Text style={styles.sbTeamName} numberOfLines={2}>
              {match.home.name}
            </Text>
            <Text style={styles.followHint}>
              {isHomeFollowed ? '★ Takipte' : '+ Takip Et'}
            </Text>
          </Pressable>

          <View style={styles.sbCenter}>
            <View
              style={[
                styles.sbClockPill,
                { backgroundColor: isLive ? theme.red : theme.headerSurface },
              ]}
            >
              <Text style={[styles.sbClockText, TabularNum]}>{match.clockDisplay}</Text>
            </View>
            <Text style={[styles.sbScore, TabularNum]}>
              {match.status === 'NS' ? 'v' : `${match.homeScore} - ${match.awayScore}`}
            </Text>
            {match.halfTimeScore ? (
              <Text style={[styles.sbHalfTime, TabularNum]}>{match.halfTimeScore}</Text>
            ) : null}
          </View>

          <Pressable
            onPress={() => toggleFavoriteTeam(match.away)}
            style={styles.sbTeam}
          >
            <TeamBadge team={match.away} size={46} />
            <Text style={styles.sbTeamName} numberOfLines={2}>
              {match.away.name}
            </Text>
            <Text style={styles.followHint}>
              {isAwayFollowed ? '★ Takipte' : '+ Takip Et'}
            </Text>
          </Pressable>
        </View>

        {/* Period Scores for Basketball / Tennis */}
        {match.periodScores && match.periodScores.length > 0 && (
          <View style={styles.periodStrip}>
            {match.periodScores.map((p) => (
              <View key={p.label} style={[styles.periodPill, { backgroundColor: theme.headerSurface }]}>
                <Text style={styles.periodLabel}>{p.label}</Text>
                <Text style={[styles.periodVal, TabularNum]}>
                  {p.home}-{p.away}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Maçkolik Underline Tabs */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.tabsRow}
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <Pressable
                key={t.key}
                onPress={() => setActiveTab(t.key)}
                style={[
                  styles.tabItem,
                  active && { borderBottomColor: theme.green, borderBottomWidth: 3 },
                ]}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: active ? '#FFFFFF' : theme.headerMuted },
                  ]}
                >
                  {t.label}
                  {t.key === 'forum' && matchMessages.length > 0 ? ` (${matchMessages.length})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Content */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && activeTab !== 'forum' && activeTab !== 'iddaa' ? (
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.green} />
            <Text style={{ color: theme.textSecondary, fontSize: 12.5 }}>
              Canlı maç verileri yükleniyor...
            </Text>
          </View>
        ) : null}

        {/* 1. DETAY (REAL EVENTS + LAST 5 FORM) */}
        {activeTab === 'detay' && !isLoading && (
          <View style={{ gap: 10 }}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                  Maç Olayları
                </Text>
                <Pressable onPress={() => refetch()} hitSlop={8}>
                  <Ionicons name="refresh" size={16} color={theme.textMuted} />
                </Pressable>
              </View>

              {!detail || detail.events.length === 0 ? (
                <Text style={[styles.emptyMsg, { color: theme.textMuted }]}>
                  Henüz kaydedilmiş gol, kart veya değişiklik yok.
                </Text>
              ) : (
                detail.events.map((ev) => {
                  const isHome = ev.side === 'home';
                  return (
                    <View
                      key={ev.id}
                      style={[styles.eventRow, { borderTopColor: theme.border }]}
                    >
                      <View style={[styles.eventSide, { alignItems: 'flex-end' }]}>
                        {isHome && (
                          <>
                            <Text style={[styles.eventPlayer, { color: theme.textPrimary }]}>
                              {ev.player} {getEventIcon(ev.type)}
                            </Text>
                            {ev.detail && (
                              <Text style={[styles.eventSub, { color: theme.textMuted }]}>
                                {ev.detail}
                              </Text>
                            )}
                          </>
                        )}
                      </View>
                      <View
                        style={[
                          styles.minPill,
                          { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
                        ]}
                      >
                        <Text style={[styles.minText, { color: theme.textPrimary }, TabularNum]}>
                          {ev.minute || '•'}
                        </Text>
                      </View>
                      <View style={[styles.eventSide, { alignItems: 'flex-start' }]}>
                        {!isHome && (
                          <>
                            <Text style={[styles.eventPlayer, { color: theme.textPrimary }]}>
                              {getEventIcon(ev.type)} {ev.player}
                            </Text>
                            {ev.detail && (
                              <Text style={[styles.eventSub, { color: theme.textMuted }]}>
                                {ev.detail}
                              </Text>
                            )}
                          </>
                        )}
                      </View>
                    </View>
                  );
                })
              )}
            </View>

            {/* Real Last 5 Games Form */}
            {detail && (detail.homeLastFive.length > 0 || detail.awayLastFive.length > 0) && (
              <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 10 }]}>
                  Son 5 Maç Formu
                </Text>

                {[
                  { team: match.home, games: detail.homeLastFive },
                  { team: match.away, games: detail.awayLastFive },
                ].map(({ team, games }) =>
                  games.length > 0 ? (
                    <View key={team.id} style={styles.formSection}>
                      <View style={styles.formTeamHeader}>
                        <TeamBadge team={team} size={18} />
                        <Text style={[styles.formTeamName, { color: theme.textPrimary }]}>
                          {team.name}
                        </Text>
                        <View style={styles.formBadges}>
                          {games.map((g, i) => (
                            <View
                              key={i}
                              style={[
                                styles.formPill,
                                {
                                  backgroundColor:
                                    g.result === 'G'
                                      ? theme.green
                                      : g.result === 'B'
                                        ? theme.yellow
                                        : theme.red,
                                },
                              ]}
                            >
                              <Text style={styles.formPillText}>{g.result}</Text>
                            </View>
                          ))}
                        </View>
                      </View>

                      {games.map((g, idx) => (
                        <View
                          key={idx}
                          style={[styles.l5Row, { borderTopColor: theme.border }]}
                        >
                          <Text style={[styles.l5Date, { color: theme.textMuted }, TabularNum]}>
                            {g.date}
                          </Text>
                          <Text
                            numberOfLines={1}
                            style={[styles.l5Opp, { color: theme.textSecondary }]}
                          >
                            {g.isHome ? 'vs' : '@'} {g.opponent}
                          </Text>
                          <Text style={[styles.l5Score, { color: theme.textPrimary }, TabularNum]}>
                            {g.score}
                          </Text>
                        </View>
                      ))}
                    </View>
                  ) : null
                )}
              </View>
            )}
          </View>
        )}

        {/* 2. İSTATİSTİK */}
        {activeTab === 'istatistik' && !isLoading && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 12 }]}>
              Canlı Maç İstatistikleri
            </Text>
            {!detail || detail.stats.length === 0 ? (
              <Text style={[styles.emptyMsg, { color: theme.textMuted }]}>
                Bu maç için henüz istatistik verisi yayınlanmadı.
              </Text>
            ) : (
              detail.stats.map((st) => {
                const total = Math.max(0.01, st.homeNum + st.awayNum);
                const homePct = Math.round((st.homeNum / total) * 100);
                const awayPct = 100 - homePct;
                return (
                  <View key={st.label} style={styles.statRow}>
                    <View style={styles.statTop}>
                      <Text style={[styles.statVal, { color: theme.textPrimary }, TabularNum]}>
                        {st.home}
                      </Text>
                      <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                        {st.label}
                      </Text>
                      <Text
                        style={[
                          styles.statVal,
                          { color: theme.textPrimary, textAlign: 'right' },
                          TabularNum,
                        ]}
                      >
                        {st.away}
                      </Text>
                    </View>
                    <View style={[styles.barTrack, { backgroundColor: theme.surfaceAlt }]}>
                      <View style={{ width: `${homePct}%`, backgroundColor: theme.green }} />
                      <View style={{ width: `${awayPct}%`, backgroundColor: theme.blue }} />
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* 3. KADRO */}
        {activeTab === 'kadro' && !isLoading && (
          <PitchLineup
            home={match.home}
            away={match.away}
            homeLineup={detail?.homeLineup}
            awayLineup={detail?.awayLineup}
            theme={theme}
          />
        )}

        {/* 4. PUAN DURUMU (EMBEDDED LIVE STANDINGS) */}
        {activeTab === 'puan' && !isLoading && (
          <View style={[styles.tableCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {!detail || detail.standings.length === 0 ? (
              <Text style={[styles.emptyMsg, { color: theme.textMuted, padding: 20 }]}>
                Bu karşılaşma için lig puan tablosu bulunamadı.
              </Text>
            ) : (
              <>
                <View style={[styles.tableHead, { backgroundColor: theme.leagueBandBg }]}>
                  <Text style={[styles.th, { width: 26, textAlign: 'center', color: theme.leagueBandSub }]}>#</Text>
                  <Text style={[styles.th, { flex: 1, color: theme.leagueBandSub }]}>Takım</Text>
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>O</Text>
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>G</Text>
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>B</Text>
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>M</Text>
                  <Text style={[styles.th, styles.numCol, { color: theme.leagueBandSub }]}>AV</Text>
                  <Text style={[styles.th, styles.ptsCol, { color: theme.leagueBandText }]}>P</Text>
                </View>
                {detail.standings.map((row) => {
                  const isMatchTeam =
                    row.team.id === match.home.id || row.team.id === match.away.id;
                  return (
                    <View
                      key={row.team.id}
                      style={[
                        styles.tableRow,
                        {
                          borderTopColor: theme.border,
                          backgroundColor: isMatchTeam ? theme.greenSoft : 'transparent',
                        },
                      ]}
                    >
                      <Text style={[styles.rankCell, { color: theme.textSecondary }, TabularNum]}>
                        {row.rank}
                      </Text>
                      <View style={styles.teamCell}>
                        <TeamBadge team={row.team} size={18} />
                        <Text
                          numberOfLines={1}
                          style={[
                            styles.teamCellText,
                            { color: theme.textPrimary, fontWeight: isMatchTeam ? '900' : '600' },
                          ]}
                        >
                          {row.team.name}
                        </Text>
                      </View>
                      <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>{row.played}</Text>
                      <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>{row.won}</Text>
                      <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>{row.drawn}</Text>
                      <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>{row.lost}</Text>
                      <Text style={[styles.numCell, { color: theme.textSecondary }, TabularNum]}>{row.gd}</Text>
                      <Text style={[styles.ptsCell, { color: theme.textPrimary }, TabularNum]}>{row.points}</Text>
                    </View>
                  );
                })}
              </>
            )}
          </View>
        )}

        {/* 5. İDDAA ORANLARI */}
        {activeTab === 'iddaa' && (
          <View style={{ gap: 10 }}>
            {!effectiveOdds || (!effectiveOdds.ms1 && !effectiveOdds.ms2 && !effectiveOdds.overOdd) ? (
              <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                <Text style={[styles.emptyMsg, { color: theme.textMuted }]}>
                  Bu maç için şu an açık oran bulunmuyor (maç tamamlanmış veya bülten henüz açılmamış olabilir).
                </Text>
              </View>
            ) : (
              <>
                {(effectiveOdds.ms1 || effectiveOdds.ms2) && (
                  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 10 }]}>
                      Maç Sonucu ({effectiveOdds.provider || 'Oranlar'})
                    </Text>
                    <View style={styles.oddsRow}>
                      {effectiveOdds.ms1 && (
                        <Pressable
                          onPress={() => pickOdd('MS', '1', effectiveOdds.ms1)}
                          style={[
                            styles.oddBox,
                            {
                              backgroundColor: isOddSelected('MS', '1') ? theme.green : theme.surfaceAlt,
                              borderColor: isOddSelected('MS', '1') ? theme.green : theme.borderStrong,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.oddLbl,
                              { color: isOddSelected('MS', '1') ? '#FFFFFF' : theme.textMuted },
                            ]}
                          >
                            MS 1
                          </Text>
                          <Text
                            style={[
                              styles.oddNum,
                              { color: isOddSelected('MS', '1') ? '#FFFFFF' : theme.textPrimary },
                              TabularNum,
                            ]}
                          >
                            {effectiveOdds.ms1.toFixed(2)}
                          </Text>
                        </Pressable>
                      )}
                      {effectiveOdds.msX && (
                        <Pressable
                          onPress={() => pickOdd('MS', 'X', effectiveOdds.msX)}
                          style={[
                            styles.oddBox,
                            {
                              backgroundColor: isOddSelected('MS', 'X') ? theme.green : theme.surfaceAlt,
                              borderColor: isOddSelected('MS', 'X') ? theme.green : theme.borderStrong,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.oddLbl,
                              { color: isOddSelected('MS', 'X') ? '#FFFFFF' : theme.textMuted },
                            ]}
                          >
                            MS X
                          </Text>
                          <Text
                            style={[
                              styles.oddNum,
                              { color: isOddSelected('MS', 'X') ? '#FFFFFF' : theme.textPrimary },
                              TabularNum,
                            ]}
                          >
                            {effectiveOdds.msX.toFixed(2)}
                          </Text>
                        </Pressable>
                      )}
                      {effectiveOdds.ms2 && (
                        <Pressable
                          onPress={() => pickOdd('MS', '2', effectiveOdds.ms2)}
                          style={[
                            styles.oddBox,
                            {
                              backgroundColor: isOddSelected('MS', '2') ? theme.green : theme.surfaceAlt,
                              borderColor: isOddSelected('MS', '2') ? theme.green : theme.borderStrong,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.oddLbl,
                              { color: isOddSelected('MS', '2') ? '#FFFFFF' : theme.textMuted },
                            ]}
                          >
                            MS 2
                          </Text>
                          <Text
                            style={[
                              styles.oddNum,
                              { color: isOddSelected('MS', '2') ? '#FFFFFF' : theme.textPrimary },
                              TabularNum,
                            ]}
                          >
                            {effectiveOdds.ms2.toFixed(2)}
                          </Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                )}

                {effectiveOdds.overOdd && effectiveOdds.underOdd && (
                  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
                    <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 10 }]}>
                      Toplam Alt / Üst ({effectiveOdds.overLine || '2.5'})
                    </Text>
                    <View style={styles.oddsRow}>
                      <Pressable
                        onPress={() =>
                          pickOdd(`${effectiveOdds.overLine || '2.5'} Alt`, 'ALT', effectiveOdds.underOdd)
                        }
                        style={[
                          styles.oddBox,
                          {
                            backgroundColor: isOddSelected(`${effectiveOdds.overLine || '2.5'} Alt`, 'ALT')
                              ? theme.green
                              : theme.surfaceAlt,
                            borderColor: isOddSelected(`${effectiveOdds.overLine || '2.5'} Alt`, 'ALT')
                              ? theme.green
                              : theme.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.oddLbl,
                            {
                              color: isOddSelected(`${effectiveOdds.overLine || '2.5'} Alt`, 'ALT')
                                ? '#FFFFFF'
                                : theme.textMuted,
                            },
                          ]}
                        >
                          Alt {effectiveOdds.overLine}
                        </Text>
                        <Text
                          style={[
                            styles.oddNum,
                            {
                              color: isOddSelected(`${effectiveOdds.overLine || '2.5'} Alt`, 'ALT')
                                ? '#FFFFFF'
                                : theme.textPrimary,
                            },
                            TabularNum,
                          ]}
                        >
                          {effectiveOdds.underOdd.toFixed(2)}
                        </Text>
                      </Pressable>

                      <Pressable
                        onPress={() =>
                          pickOdd(`${effectiveOdds.overLine || '2.5'} Üst`, 'ÜST', effectiveOdds.overOdd)
                        }
                        style={[
                          styles.oddBox,
                          {
                            backgroundColor: isOddSelected(`${effectiveOdds.overLine || '2.5'} Üst`, 'ÜST')
                              ? theme.green
                              : theme.surfaceAlt,
                            borderColor: isOddSelected(`${effectiveOdds.overLine || '2.5'} Üst`, 'ÜST')
                              ? theme.green
                              : theme.borderStrong,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.oddLbl,
                            {
                              color: isOddSelected(`${effectiveOdds.overLine || '2.5'} Üst`, 'ÜST')
                                ? '#FFFFFF'
                                : theme.textMuted,
                            },
                          ]}
                        >
                          Üst {effectiveOdds.overLine}
                        </Text>
                        <Text
                          style={[
                            styles.oddNum,
                            {
                              color: isOddSelected(`${effectiveOdds.overLine || '2.5'} Üst`, 'ÜST')
                                ? '#FFFFFF'
                                : theme.textPrimary,
                            },
                            TabularNum,
                          ]}
                        >
                          {effectiveOdds.overOdd.toFixed(2)}
                        </Text>
                      </Pressable>
                    </View>
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* 6. MAÇKOLİK FORUM & SKOR TAHMİNİ */}
        {activeTab === 'forum' && (
          <View style={{ gap: 10 }}>
            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <View style={styles.cardHeaderRow}>
                <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
                  Skor Tahmini (+25 TP)
                </Text>
              </View>
              {myPred ? (
                <View style={[styles.predDone, { backgroundColor: theme.greenSoft }]}>
                  <Ionicons name="checkmark-circle" size={18} color={theme.green} />
                  <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '700' }}>
                    Tahminin: {match.home.shortName} {myPred.homeScore} - {myPred.awayScore}{' '}
                    {match.away.shortName}
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.predRow}>
                    <View style={styles.stepper}>
                      <Text style={[styles.stepperTeam, { color: theme.textSecondary }]}>
                        {match.home.shortName}
                      </Text>
                      <View style={styles.stepperBtns}>
                        <Pressable
                          onPress={() => setPredHome((v) => Math.max(0, v - 1))}
                          style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                        >
                          <Text style={[styles.stepChar, { color: theme.textPrimary }]}>-</Text>
                        </Pressable>
                        <Text style={[styles.stepVal, { color: theme.textPrimary }, TabularNum]}>
                          {predHome}
                        </Text>
                        <Pressable
                          onPress={() => setPredHome((v) => v + 1)}
                          style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                        >
                          <Text style={[styles.stepChar, { color: theme.textPrimary }]}>+</Text>
                        </Pressable>
                      </View>
                    </View>

                    <Text style={[styles.stepVal, { color: theme.textMuted }]}>:</Text>

                    <View style={styles.stepper}>
                      <Text style={[styles.stepperTeam, { color: theme.textSecondary }]}>
                        {match.away.shortName}
                      </Text>
                      <View style={styles.stepperBtns}>
                        <Pressable
                          onPress={() => setPredAway((v) => Math.max(0, v - 1))}
                          style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                        >
                          <Text style={[styles.stepChar, { color: theme.textPrimary }]}>-</Text>
                        </Pressable>
                        <Text style={[styles.stepVal, { color: theme.textPrimary }, TabularNum]}>
                          {predAway}
                        </Text>
                        <Pressable
                          onPress={() => setPredAway((v) => v + 1)}
                          style={[styles.stepBtn, { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong }]}
                        >
                          <Text style={[styles.stepChar, { color: theme.textPrimary }]}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>

                  <Pressable
                    onPress={() => submitPrediction(match.id, predHome, predAway)}
                    style={[styles.submitBtn, { backgroundColor: theme.green }]}
                  >
                    <Text style={styles.submitBtnText}>Tahmini Gönder</Text>
                  </Pressable>
                </>
              )}
            </View>

            <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 8 }]}>
                Maç Forumu
              </Text>
              <View style={styles.tagRow}>
                {[
                  { label: 'Tarafsız', val: undefined },
                  { label: match.home.shortName, val: match.home.shortName },
                  { label: match.away.shortName, val: match.away.shortName },
                ].map((opt) => {
                  const active = teamTag === opt.val;
                  return (
                    <Pressable
                      key={opt.label}
                      onPress={() => setTeamTag(opt.val)}
                      style={[
                        styles.tagChip,
                        {
                          backgroundColor: active ? theme.headerBg : theme.surfaceAlt,
                          borderColor: active ? theme.headerBg : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: active ? '#FFFFFF' : theme.textSecondary,
                          fontSize: 11.5,
                          fontWeight: '700',
                        }}
                      >
                        {opt.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.chatInputRow}>
                <TextInput
                  value={chatText}
                  onChangeText={setChatText}
                  placeholder="Maç yorumunu yaz..."
                  placeholderTextColor={theme.textMuted}
                  style={[
                    styles.chatInput,
                    {
                      backgroundColor: theme.surfaceAlt,
                      borderColor: theme.borderStrong,
                      color: theme.textPrimary,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => {
                    if (!chatText.trim()) return;
                    addChatMessage(match.id, chatText, teamTag);
                    setChatText('');
                  }}
                  style={[styles.chatSend, { backgroundColor: theme.green }]}
                >
                  <Ionicons name="send" size={16} color="#FFFFFF" />
                </Pressable>
              </View>

              <View style={{ marginTop: 10, gap: 8 }}>
                {matchMessages.length === 0 ? (
                  <Text style={[styles.emptyMsg, { color: theme.textMuted }]}>
                    Bu maçta henüz yorum yok. İlk yorumu sen bırak!
                  </Text>
                ) : (
                  matchMessages.map((msg) => (
                    <View
                      key={msg.id}
                      style={[
                        styles.chatCard,
                        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                      ]}
                    >
                      <View style={styles.chatTop}>
                        <Text style={[styles.chatAuthor, { color: theme.textPrimary }]}>
                          {msg.author} {msg.teamTag ? `[${msg.teamTag}]` : ''}
                        </Text>
                        <Text style={[styles.chatTime, { color: theme.textMuted }]}>
                          {msg.timestamp}
                        </Text>
                      </View>
                      <Text style={[styles.chatBody, { color: theme.textSecondary }]}>
                        {msg.text}
                      </Text>
                      <Pressable
                        onPress={() => toggleChatLike(msg.id)}
                        style={styles.likeRow}
                      >
                        <Ionicons
                          name={msg.likedByMe ? 'heart' : 'heart-outline'}
                          size={14}
                          color={msg.likedByMe ? theme.red : theme.textMuted}
                        />
                        <Text style={[{ fontSize: 11, color: theme.textMuted }, TabularNum]}>
                          {msg.likes}
                        </Text>
                      </Pressable>
                    </View>
                  ))
                )}
              </View>
            </View>
          </View>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  fallback: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 12 },
  backBtnFallback: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 8 },
  hero: {},
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingBottom: 8,
  },
  navIconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: { flex: 1, alignItems: 'center', paddingHorizontal: 8 },
  navLeague: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
  navVenue: { color: '#9AB3CC', fontSize: 10.5, marginTop: 1 },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  sbTeam: { flex: 1, alignItems: 'center', gap: 5 },
  sbTeamName: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '800', textAlign: 'center' },
  followHint: { color: '#9AB3CC', fontSize: 10, fontWeight: '700' },
  sbCenter: { alignItems: 'center', paddingHorizontal: 8 },
  sbClockPill: { paddingHorizontal: 10, paddingVertical: 3, borderRadius: 99, marginBottom: 4 },
  sbClockText: { color: '#FFFFFF', fontSize: 11, fontWeight: '800' },
  sbScore: { color: '#FFFFFF', fontSize: 30, fontWeight: '900' },
  sbHalfTime: { color: '#9AB3CC', fontSize: 11.5, fontWeight: '700', marginTop: 2 },
  periodStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
    paddingBottom: 10,
  },
  periodPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    alignItems: 'center',
  },
  periodLabel: { color: '#9AB3CC', fontSize: 9.5, fontWeight: '700' },
  periodVal: { color: '#FFFFFF', fontSize: 11.5, fontWeight: '800' },
  tabsRow: { paddingHorizontal: 8 },
  tabItem: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabText: { fontSize: 12, fontWeight: '800' },
  bodyContent: { padding: 12, paddingBottom: 110, gap: 10 },
  loadingWrap: { paddingVertical: 50, alignItems: 'center', gap: 10 },
  card: { borderRadius: 10, borderWidth: 1, padding: 13 },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  cardTitle: { fontSize: 14, fontWeight: '800' },
  emptyMsg: { fontSize: 12.5, textAlign: 'center', paddingVertical: 12 },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  eventSide: { flex: 1 },
  eventPlayer: { fontSize: 12.5, fontWeight: '700' },
  eventSub: { fontSize: 10.5, marginTop: 1 },
  minPill: {
    marginHorizontal: 8,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  minText: { fontSize: 11, fontWeight: '800' },
  formSection: { marginBottom: 12 },
  formTeamHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  formTeamName: { flex: 1, fontSize: 12.5, fontWeight: '800' },
  formBadges: { flexDirection: 'row', gap: 4 },
  formPill: {
    width: 18,
    height: 18,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formPillText: { color: '#FFFFFF', fontSize: 10, fontWeight: '900' },
  l5Row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 5,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  l5Date: { width: 42, fontSize: 11 },
  l5Opp: { flex: 1, fontSize: 12, fontWeight: '600' },
  l5Score: { fontSize: 12, fontWeight: '800' },
  statRow: { marginBottom: 12 },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 5,
  },
  statVal: { fontSize: 12.5, fontWeight: '800', width: 46 },
  statLabel: { fontSize: 11.5, fontWeight: '600', textAlign: 'center', flex: 1 },
  barTrack: { height: 7, borderRadius: 4, flexDirection: 'row', overflow: 'hidden', gap: 2 },
  tableCard: { borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  tableHead: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, paddingHorizontal: 8 },
  th: { fontSize: 11, fontWeight: '800' },
  numCol: { width: 26, textAlign: 'center' },
  ptsCol: { width: 30, textAlign: 'center' },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  rankCell: { width: 26, textAlign: 'center', fontSize: 11.5, fontWeight: '800' },
  teamCell: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6, paddingRight: 4 },
  teamCellText: { fontSize: 12, flexShrink: 1 },
  numCell: { width: 26, textAlign: 'center', fontSize: 11.5 },
  ptsCell: { width: 30, textAlign: 'center', fontSize: 12.5, fontWeight: '900' },
  oddsRow: { flexDirection: 'row', gap: 8 },
  oddBox: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 11,
    alignItems: 'center',
  },
  oddLbl: { fontSize: 11, fontWeight: '700' },
  oddNum: { fontSize: 16, fontWeight: '900', marginTop: 2 },
  predDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    borderRadius: 8,
  },
  predRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginVertical: 8,
  },
  stepper: { alignItems: 'center', gap: 5 },
  stepperTeam: { fontSize: 12, fontWeight: '800' },
  stepperBtns: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepChar: { fontSize: 17, fontWeight: '800' },
  stepVal: { fontSize: 20, fontWeight: '900', minWidth: 22, textAlign: 'center' },
  submitBtn: { borderRadius: 8, paddingVertical: 10, alignItems: 'center', marginTop: 6 },
  submitBtnText: { color: '#FFFFFF', fontSize: 13.5, fontWeight: '900' },
  tagRow: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  tagChip: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 6, borderWidth: 1 },
  chatInputRow: { flexDirection: 'row', gap: 8 },
  chatInput: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  chatSend: { width: 40, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  chatCard: { borderRadius: 8, borderWidth: 1, padding: 10 },
  chatTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
  chatAuthor: { fontSize: 12, fontWeight: '800' },
  chatTime: { fontSize: 10.5 },
  chatBody: { fontSize: 12.5, lineHeight: 17 },
  likeRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 6 },
});
