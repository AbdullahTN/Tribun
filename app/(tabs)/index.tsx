import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MatchRow } from '../../src/components/MatchRow';
import { TeamBadge } from '../../src/components/TeamBadge';
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors, Radius, TabularNumStyle } from '../../src/theme/tokens';
import { Match, SportType } from '../../src/types/sports';

const SPORTS: { key: SportType; label: string; emoji: string }[] = [
  { key: 'football', label: 'Futbol', emoji: '⚽' },
  { key: 'basketball', label: 'Basketbol', emoji: '🏀' },
  { key: 'tennis', label: 'Tenis', emoji: '🎾' },
];

const DATES = [
  { offset: -1, label: 'Dün' },
  { offset: 0, label: 'Bugün' },
  { offset: 1, label: 'Yarın' },
];

export default function LiveScoresScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);

  const matches = useTribunStore((s) => s.matches);
  const selectedSport = useTribunStore((s) => s.selectedSport);
  const selectedDateOffset = useTribunStore((s) => s.selectedDateOffset);
  const onlyLive = useTribunStore((s) => s.onlyLive);
  const searchQuery = useTribunStore((s) => s.searchQuery);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const isSyncingApi = useTribunStore((s) => s.isSyncingApi);
  const dataSourceStatus = useTribunStore((s) => s.dataSourceStatus);

  const setSelectedSport = useTribunStore((s) => s.setSelectedSport);
  const setSelectedDateOffset = useTribunStore((s) => s.setSelectedDateOffset);
  const setOnlyLive = useTribunStore((s) => s.setOnlyLive);
  const setSearchQuery = useTribunStore((s) => s.setSearchQuery);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const syncFromApi = useTribunStore((s) => s.syncFromApi);
  const triggerDemoGoal = useTribunStore((s) => s.triggerDemoGoal);

  const liveCountsBySport = useMemo(() => {
    const counts: Record<SportType, number> = { football: 0, basketball: 0, tennis: 0 };
    matches.forEach((m) => {
      if (m.status === 'LIVE') counts[m.sport] += 1;
    });
    return counts;
  }, [matches]);

  const totalLive =
    liveCountsBySport.football + liveCountsBySport.basketball + liveCountsBySport.tennis;

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (m.sport !== selectedSport) return false;
      if (onlyLive) {
        if (m.status !== 'LIVE') return false;
      } else if (!q && m.dateOffset !== selectedDateOffset) {
        return false;
      }
      if (q) {
        const hay = `${m.home.name} ${m.away.name} ${m.leagueName}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, selectedSport, selectedDateOffset, onlyLive, searchQuery]);

  const groupedLeagues = useMemo(() => {
    const map = new Map<
      string,
      { leagueId: string; leagueName: string; leagueCountry: string; leagueFlag: string; matches: Match[] }
    >();
    filteredMatches.forEach((m) => {
      if (!map.has(m.leagueId)) {
        map.set(m.leagueId, {
          leagueId: m.leagueId,
          leagueName: m.leagueName,
          leagueCountry: m.leagueCountry,
          leagueFlag: m.leagueFlag,
          matches: [],
        });
      }
      map.get(m.leagueId)!.matches.push(m);
    });
    return Array.from(map.values());
  }, [filteredMatches]);

  const spotlightMatch = useMemo(() => {
    return filteredMatches.find((m) => m.status === 'LIVE') ?? filteredMatches[0];
  }, [filteredMatches]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top iOS Navigation Bar */}
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <View style={styles.logoMark}>
            <Ionicons name="pulse" size={18} color="#04130C" />
          </View>
          <View>
            <Text style={styles.brandTitle}>Tribün</Text>
            <Text style={styles.brandSub} numberOfLines={1}>
              Canlı Maç Sonuçları
            </Text>
          </View>
        </View>

        <View style={styles.headerRight}>
          <Pressable
            onPress={() => triggerDemoGoal(spotlightMatch?.id)}
            style={({ pressed }) => [styles.demoBtn, pressed && { opacity: 0.75 }]}
          >
            <Ionicons name="flash" size={14} color={Colors.accentBright} />
            <Text style={styles.demoBtnText}>Gol Testi</Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setSearchOpen((v) => !v);
              if (searchOpen) setSearchQuery('');
            }}
            style={styles.iconBtn}
          >
            <Ionicons
              name={searchOpen ? 'close' : 'search'}
              size={19}
              color={Colors.textPrimary}
            />
          </Pressable>
        </View>
      </View>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <View style={styles.searchWrap}>
          <Ionicons name="search" size={16} color={Colors.textMuted} />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder="Takım, lig veya oyuncu ara..."
            placeholderTextColor={Colors.textMuted}
            style={styles.searchInput}
            autoFocus
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <Pressable onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={17} color={Colors.textMuted} />
            </Pressable>
          )}
        </View>
      )}

      {/* Sport Selector Pills */}
      <View style={styles.sportRow}>
        {SPORTS.map((sp) => {
          const active = selectedSport === sp.key;
          const liveCnt = liveCountsBySport[sp.key];
          return (
            <Pressable
              key={sp.key}
              onPress={() => setSelectedSport(sp.key)}
              style={[styles.sportPill, active && styles.sportPillActive]}
            >
              <Text style={styles.sportEmoji}>{sp.emoji}</Text>
              <Text style={[styles.sportLabel, active && styles.sportLabelActive]}>
                {sp.label}
              </Text>
              {liveCnt > 0 && (
                <View style={[styles.sportLiveBadge, active && styles.sportLiveBadgeActive]}>
                  <Text style={[styles.sportLiveText, TabularNumStyle]}>{liveCnt}</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>

      {/* Date Strip + Only Live Toggle */}
      <View style={styles.filterRow}>
        <View style={styles.datePills}>
          {DATES.map((d) => {
            const active = !onlyLive && selectedDateOffset === d.offset;
            return (
              <Pressable
                key={d.offset}
                onPress={() => {
                  setOnlyLive(false);
                  setSelectedDateOffset(d.offset);
                }}
                style={[styles.dateBtn, active && styles.dateBtnActive]}
              >
                <Text style={[styles.dateText, active && styles.dateTextActive]}>
                  {d.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={() => setOnlyLive(!onlyLive)}
          style={[styles.liveFilterBtn, onlyLive && styles.liveFilterBtnActive]}
        >
          <View style={[styles.redDot, onlyLive && { backgroundColor: '#FFFFFF' }]} />
          <Text style={[styles.liveFilterText, onlyLive && styles.liveFilterTextActive]}>
            CANLI ({totalLive})
          </Text>
        </Pressable>
      </View>

      {/* Main Feed */}
      <ScrollView
        style={styles.feed}
        contentContainerStyle={styles.feedContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isSyncingApi}
            onRefresh={syncFromApi}
            tintColor={Colors.accentBright}
          />
        }
      >
        {/* Spotlight Live Derby Card */}
        {spotlightMatch && spotlightMatch.status === 'LIVE' && !searchQuery && (
          <Pressable
            onPress={() => router.push(`/match/${spotlightMatch.id}`)}
            style={({ pressed }) => [pressed && { opacity: 0.92 }]}
          >
            <LinearGradient
              colors={['#122B24', '#0F1B2E']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={styles.spotlightCard}
            >
              <View style={styles.spotlightTop}>
                <View style={styles.spotlightLeague}>
                  <Text style={styles.spotlightFlag}>{spotlightMatch.leagueFlag}</Text>
                  <Text style={styles.spotlightLeagueText}>{spotlightMatch.leagueName}</Text>
                </View>
                <View style={styles.spotlightLivePill}>
                  <View style={styles.redDot} />
                  <Text style={[styles.spotlightLiveText, TabularNumStyle]}>
                    {spotlightMatch.clockDisplay}
                  </Text>
                </View>
              </View>

              <View style={styles.spotlightBody}>
                <View style={styles.spotlightTeam}>
                  <TeamBadge team={spotlightMatch.home} size={42} />
                  <Text style={styles.spotlightTeamName} numberOfLines={1}>
                    {spotlightMatch.home.name}
                  </Text>
                </View>

                <View style={styles.spotlightScoreWrap}>
                  <Text style={[styles.spotlightScore, TabularNumStyle]}>
                    {spotlightMatch.homeScore} - {spotlightMatch.awayScore}
                  </Text>
                  <Text style={styles.spotlightVenue} numberOfLines={1}>
                    {spotlightMatch.venue}
                  </Text>
                </View>

                <View style={styles.spotlightTeam}>
                  <TeamBadge team={spotlightMatch.away} size={42} />
                  <Text style={styles.spotlightTeamName} numberOfLines={1}>
                    {spotlightMatch.away.name}
                  </Text>
                </View>
              </View>

              <View style={styles.spotlightFooter}>
                <Text style={styles.spotlightHint}>
                  Canlı istatistik, 2D kadro ve tribün sohbeti için dokun
                </Text>
                <Ionicons name="chevron-forward" size={16} color={Colors.accentBright} />
              </View>
            </LinearGradient>
          </Pressable>
        )}

        {/* Grouped Leagues */}
        {groupedLeagues.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="calendar-outline" size={34} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Bu filtrede maç bulunamadı</Text>
            <Text style={styles.emptySub}>
              Farklı bir gün seçebilir veya "CANLI" filtresini kapatabilirsin.
            </Text>
          </View>
        ) : (
          groupedLeagues.map((group) => (
            <View key={group.leagueId} style={styles.leagueCard}>
              <View style={styles.leagueHeader}>
                <Text style={styles.leagueFlag}>{group.leagueFlag}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={styles.leagueName}>{group.leagueName}</Text>
                  <Text style={styles.leagueCountry}>{group.leagueCountry}</Text>
                </View>
                <View style={styles.leagueCountPill}>
                  <Text style={[styles.leagueCountText, TabularNumStyle]}>
                    {group.matches.length}
                  </Text>
                </View>
              </View>

              {group.matches.map((match) => (
                <MatchRow
                  key={match.id}
                  match={match}
                  isFavorite={favoriteMatchIds.includes(match.id)}
                  onPress={() => router.push(`/match/${match.id}`)}
                  onToggleFavorite={() => toggleFavoriteMatch(match.id)}
                />
              ))}
            </View>
          ))
        )}

        {/* Subtle Hybrid Engine Status Footer */}
        <View style={styles.statusFooter}>
          <Ionicons name="radio" size={13} color={Colors.accentBright} />
          <Text style={styles.statusFooterText}>{dataSourceStatus}</Text>
        </View>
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
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    color: Colors.textPrimary,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.4,
  },
  brandSub: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginTop: -2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  demoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  demoBtnText: {
    color: Colors.accentBright,
    fontSize: 11,
    fontWeight: '800',
  },
  iconBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginHorizontal: 16,
    marginBottom: 10,
    paddingHorizontal: 12,
    paddingVertical: 9,
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  searchInput: {
    flex: 1,
    color: Colors.textPrimary,
    fontSize: 14,
  },
  sportRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    gap: 8,
    marginBottom: 10,
  },
  sportPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sportPillActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  sportEmoji: {
    fontSize: 14,
  },
  sportLabel: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  sportLabelActive: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
  sportLiveBadge: {
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  sportLiveBadgeActive: {
    backgroundColor: Colors.accent,
  },
  sportLiveText: {
    color: '#04130C',
    fontSize: 10,
    fontWeight: '900',
  },
  filterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  datePills: {
    flexDirection: 'row',
    gap: 6,
  },
  dateBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  dateBtnActive: {
    backgroundColor: Colors.textPrimary,
    borderColor: Colors.textPrimary,
  },
  dateText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  dateTextActive: {
    color: Colors.bg,
    fontWeight: '800',
  },
  liveFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.liveSoft,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.35)',
  },
  liveFilterBtnActive: {
    backgroundColor: Colors.live,
    borderColor: Colors.live,
  },
  redDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.live,
  },
  liveFilterText: {
    color: Colors.live,
    fontSize: 11,
    fontWeight: '800',
  },
  liveFilterTextActive: {
    color: '#FFFFFF',
  },
  feed: {
    flex: 1,
  },
  feedContent: {
    paddingHorizontal: 16,
    paddingBottom: 110,
    gap: 12,
  },
  spotlightCard: {
    borderRadius: Radius.xl,
    padding: 15,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  spotlightTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  spotlightLeague: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  spotlightFlag: {
    fontSize: 14,
  },
  spotlightLeagueText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  spotlightLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.liveSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  spotlightLiveText: {
    color: Colors.live,
    fontSize: 11,
    fontWeight: '800',
  },
  spotlightBody: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  spotlightTeam: {
    flex: 1,
    alignItems: 'center',
    gap: 6,
  },
  spotlightTeamName: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  spotlightScoreWrap: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  spotlightScore: {
    color: Colors.textPrimary,
    fontSize: 28,
    fontWeight: '900',
    letterSpacing: 1,
  },
  spotlightVenue: {
    color: Colors.textMuted,
    fontSize: 10.5,
    marginTop: 2,
    maxWidth: 120,
    textAlign: 'center',
  },
  spotlightFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderStrong,
    paddingTop: 9,
  },
  spotlightHint: {
    color: Colors.accentBright,
    fontSize: 11.5,
    fontWeight: '600',
  },
  leagueCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  leagueHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    backgroundColor: Colors.bgElevated,
  },
  leagueFlag: {
    fontSize: 18,
  },
  leagueName: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
  },
  leagueCountry: {
    color: Colors.textMuted,
    fontSize: 11,
    fontWeight: '600',
  },
  leagueCountPill: {
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  leagueCountText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
  },
  emptyCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 28,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    textAlign: 'center',
  },
  statusFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 8,
  },
  statusFooterText: {
    color: Colors.textMuted,
    fontSize: 11.5,
    fontWeight: '600',
  },
});
