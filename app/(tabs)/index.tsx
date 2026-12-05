import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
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
import { isoToDate, MainFilterMode, useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';
import { Match, SportType } from '../../src/types/sports';

const SPORTS: { key: SportType; label: string; icon: keyof typeof Ionicons.glyphMap }[] = [
  { key: 'football', label: 'FUTBOL', icon: 'football-outline' },
  { key: 'basketball', label: 'BASKETBOL', icon: 'basketball-outline' },
  { key: 'tennis', label: 'TENİS', icon: 'tennisball-outline' },
];

function formatTurkishDateLabel(iso: string): string {
  const dt = isoToDate(iso);
  const now = new Date();
  const toKey = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const today = toKey(now);
  const yest = new Date(now);
  yest.setDate(now.getDate() - 1);
  const tom = new Date(now);
  tom.setDate(now.getDate() + 1);

  const base = dt.toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    weekday: 'short',
  });
  if (iso === today) return `Bugün · ${base}`;
  if (iso === toKey(yest)) return `Dün · ${base}`;
  if (iso === toKey(tom)) return `Yarın · ${base}`;
  return base;
}

export default function MackolikLiveScoresScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [collapsedLeagues, setCollapsedLeagues] = useState<Record<string, boolean>>({});

  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const selectedSport = useTribunStore((s) => s.selectedSport);
  const selectedDateIso = useTribunStore((s) => s.selectedDateIso);
  const filterMode = useTribunStore((s) => s.filterMode);
  const searchQuery = useTribunStore((s) => s.searchQuery);
  const matches = useTribunStore((s) => s.matches);
  const isLoadingMatches = useTribunStore((s) => s.isLoadingMatches);
  const isRefreshing = useTribunStore((s) => s.isRefreshing);
  const fetchError = useTribunStore((s) => s.fetchError);
  const lastUpdatedText = useTribunStore((s) => s.lastUpdatedText);
  const activeSourceLabel = useTribunStore((s) => s.activeSourceLabel);
  const apiWarning = useTribunStore((s) => s.apiWarning);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const favoriteTeams = useTribunStore((s) => s.favoriteTeams);
  const couponSlip = useTribunStore((s) => s.couponSlip);

  const toggleTheme = useTribunStore((s) => s.toggleTheme);
  const setSelectedSport = useTribunStore((s) => s.setSelectedSport);
  const shiftDate = useTribunStore((s) => s.shiftDate);
  const setDateIso = useTribunStore((s) => s.setDateIso);
  const setFilterMode = useTribunStore((s) => s.setFilterMode);
  const setSearchQuery = useTribunStore((s) => s.setSearchQuery);
  const loadMatches = useTribunStore((s) => s.loadMatches);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const toggleCouponPick = useTribunStore((s) => s.toggleCouponPick);

  const liveCount = useMemo(
    () => matches.filter((m) => m.status === 'LIVE' || m.status === 'HT').length,
    [matches]
  );

  const filteredMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return matches.filter((m) => {
      if (filterMode === 'live' && m.status !== 'LIVE' && m.status !== 'HT') return false;
      if (filterMode === 'iddaa' && (!m.odds || (!m.odds.ms1 && !m.odds.ms2))) return false;
      if (filterMode === 'favorites') {
        const isFav =
          favoriteMatchIds.includes(m.id) ||
          favoriteTeams.some((t) => t.id === m.home.id || t.id === m.away.id);
        if (!isFav) return false;
      }
      if (q) {
        const hay = `${m.home.name} ${m.away.name} ${m.leagueName} ${m.leagueCountry}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [matches, filterMode, searchQuery, favoriteMatchIds, favoriteTeams]);

  const groupedLeagues = useMemo(() => {
    const map = new Map<
      string,
      {
        slug: string;
        name: string;
        country: string;
        flag: string;
        matches: Match[];
      }
    >();
    filteredMatches.forEach((m) => {
      const key = `${m.leagueSlug}::${m.leagueName}`;
      if (!map.has(key)) {
        map.set(key, {
          slug: m.leagueSlug,
          name: m.leagueName,
          country: m.leagueCountry,
          flag: m.leagueFlag,
          matches: [],
        });
      }
      map.get(key)!.matches.push(m);
    });
    return Array.from(map.values());
  }, [filteredMatches]);

  const toggleCollapse = (key: string) => {
    setCollapsedLeagues((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const jumpToday = () => {
    const d = new Date();
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate()
    ).padStart(2, '0')}`;
    setDateIso(iso);
  };

  const FILTER_TABS: { key: MainFilterMode; label: string }[] = [
    { key: 'all', label: `Tümü (${matches.length})` },
    { key: 'live', label: `Canlı (${liveCount})` },
    { key: 'iddaa', label: 'İddaa' },
    { key: 'favorites', label: 'Favoriler' },
  ];

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      {/* Signature Maçkolik Deep Navy Header */}
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 6 }]}>
        <View style={styles.headerTop}>
          <View style={styles.brandWrap}>
            <View style={[styles.liveBeacon, { backgroundColor: theme.red }]} />
            <Text style={styles.brandText}>TRİBÜN</Text>
            <Text style={[styles.brandSub, { color: theme.headerMuted }]}>CANLI SKOR</Text>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => loadMatches()}
              style={[styles.headerIconBtn, { backgroundColor: theme.headerSurface }]}
            >
              <Ionicons name="refresh" size={17} color="#FFFFFF" />
            </Pressable>
            <Pressable
              onPress={toggleTheme}
              style={[styles.headerIconBtn, { backgroundColor: theme.headerSurface }]}
            >
              <Ionicons
                name={themeMode === 'light' ? 'moon-outline' : 'sunny-outline'}
                size={17}
                color="#FFFFFF"
              />
            </Pressable>
            <Pressable
              onPress={() => {
                setSearchOpen((v) => !v);
                if (searchOpen) setSearchQuery('');
              }}
              style={[styles.headerIconBtn, { backgroundColor: theme.headerSurface }]}
            >
              <Ionicons name={searchOpen ? 'close' : 'search'} size={17} color="#FFFFFF" />
            </Pressable>
          </View>
        </View>

        {/* Expandable Search */}
        {searchOpen && (
          <View style={[styles.searchBar, { backgroundColor: theme.headerSurface }]}>
            <Ionicons name="search" size={15} color={theme.headerMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Takım veya lig ara..."
              placeholderTextColor={theme.headerMuted}
              style={styles.searchInput}
              autoFocus
            />
            {searchQuery.length > 0 && (
              <Pressable onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={16} color={theme.headerMuted} />
              </Pressable>
            )}
          </View>
        )}

        {/* Sport Selector Strip (Classic Maçkolik Underline Tabs) */}
        <View style={styles.sportTabs}>
          {SPORTS.map((sp) => {
            const active = selectedSport === sp.key;
            return (
              <Pressable
                key={sp.key}
                onPress={() => setSelectedSport(sp.key)}
                style={[
                  styles.sportTab,
                  active && { borderBottomColor: theme.green, borderBottomWidth: 3 },
                ]}
              >
                <Ionicons
                  name={sp.icon}
                  size={15}
                  color={active ? '#FFFFFF' : theme.headerMuted}
                />
                <Text
                  style={[
                    styles.sportTabText,
                    { color: active ? '#FFFFFF' : theme.headerMuted },
                  ]}
                >
                  {sp.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Maçkolik Sub-Filter Bar: Tümü | Canlı | İddaa | Favoriler */}
      <View
        style={[
          styles.filterBar,
          { backgroundColor: theme.surface, borderBottomColor: theme.border },
        ]}
      >
        {FILTER_TABS.map((tab) => {
          const active = filterMode === tab.key;
          const isLiveTab = tab.key === 'live';
          return (
            <Pressable
              key={tab.key}
              onPress={() => setFilterMode(tab.key)}
              style={[
                styles.filterBtn,
                active && {
                  backgroundColor: isLiveTab
                    ? theme.red
                    : tab.key === 'iddaa'
                      ? theme.green
                      : theme.headerBg,
                },
              ]}
            >
              {isLiveTab && (
                <View
                  style={[
                    styles.tinyLiveDot,
                    { backgroundColor: active ? '#FFFFFF' : theme.red },
                  ]}
                />
              )}
              <Text
                numberOfLines={1}
                style={[
                  styles.filterText,
                  {
                    color: active
                      ? '#FFFFFF'
                      : isLiveTab && liveCount > 0
                        ? theme.red
                        : theme.textSecondary,
                  },
                  TabularNum,
                ]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Date Navigation Strip (< 5 Aralık Cumartesi >) */}
      <View
        style={[
          styles.dateBar,
          { backgroundColor: theme.surfaceAlt, borderBottomColor: theme.border },
        ]}
      >
        <Pressable onPress={() => shiftDate(-1)} hitSlop={10} style={styles.dateArrow}>
          <Ionicons name="chevron-back" size={18} color={theme.textPrimary} />
        </Pressable>

        <Pressable onPress={jumpToday} style={styles.dateCenter}>
          <Ionicons name="calendar-outline" size={14} color={theme.textSecondary} />
          <Text style={[styles.dateLabel, { color: theme.textPrimary }]}>
            {formatTurkishDateLabel(selectedDateIso)}
          </Text>
        </Pressable>

        <Pressable onPress={() => shiftDate(1)} hitSlop={10} style={styles.dateArrow}>
          <Ionicons name="chevron-forward" size={18} color={theme.textPrimary} />
        </Pressable>
      </View>

      {/* Match List */}
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadMatches()}
            tintColor={theme.green}
          />
        }
      >
        {isLoadingMatches ? (
          <View style={styles.stateBox}>
            <ActivityIndicator size="large" color={theme.green} />
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              Canlı maçlar yükleniyor...
            </Text>
          </View>
        ) : fetchError ? (
          <View style={[styles.stateCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="cloud-offline-outline" size={32} color={theme.red} />
            <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
              Bağlantı Hatası
            </Text>
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>{fetchError}</Text>
            <Pressable
              onPress={() => loadMatches()}
              style={[styles.retryBtn, { backgroundColor: theme.headerBg }]}
            >
              <Text style={styles.retryBtnText}>Tekrar Dene</Text>
            </Pressable>
          </View>
        ) : groupedLeagues.length === 0 ? (
          <View style={[styles.stateCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="football-outline" size={32} color={theme.textMuted} />
            <Text style={[styles.stateTitle, { color: theme.textPrimary }]}>
              {filterMode === 'live'
                ? 'Şu an canlı maç bulunmuyor'
                : filterMode === 'favorites'
                  ? 'Henüz favori maç seçmedin'
                  : 'Bu tarihte maç bulunamadı'}
            </Text>
            <Text style={[styles.stateText, { color: theme.textSecondary }]}>
              {filterMode !== 'all'
                ? 'Tüm maçları görmek için "Tümü" sekmesine geçebilirsin.'
                : 'Üstteki oklarla önceki veya sonraki günlere bakabilirsin.'}
            </Text>
            {filterMode !== 'all' && (
              <Pressable
                onPress={() => setFilterMode('all')}
                style={[styles.retryBtn, { backgroundColor: theme.headerBg }]}
              >
                <Text style={styles.retryBtnText}>Tüm Maçları Göster</Text>
              </Pressable>
            )}
          </View>
        ) : (
          groupedLeagues.map((grp) => {
            const key = `${grp.slug}::${grp.name}`;
            const isCollapsed = Boolean(collapsedLeagues[key]);
            return (
              <View key={key} style={[styles.leagueSection, { borderBottomColor: theme.border }]}>
                {/* Iconic Maçkolik League Band */}
                <Pressable
                  onPress={() => toggleCollapse(key)}
                  style={[styles.leagueBand, { backgroundColor: theme.leagueBandBg }]}
                >
                  <Text style={styles.leagueFlag}>{grp.flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      numberOfLines={1}
                      style={[styles.leagueName, { color: theme.leagueBandText }]}
                    >
                      {grp.country.toUpperCase()} · {grp.name}
                    </Text>
                  </View>

                  <Pressable
                    onPress={(e) => {
                      e.stopPropagation?.();
                      router.push({ pathname: '/(tabs)/ligler', params: { league: grp.slug } });
                    }}
                    hitSlop={6}
                    style={[styles.standingsShortcut, { borderColor: theme.borderStrong }]}
                  >
                    <Text style={[styles.standingsShortcutText, { color: theme.leagueBandSub }]}>
                      Puan
                    </Text>
                  </Pressable>

                  <Ionicons
                    name={isCollapsed ? 'chevron-down' : 'chevron-up'}
                    size={16}
                    color={theme.leagueBandSub}
                  />
                </Pressable>

                {!isCollapsed &&
                  grp.matches.map((m) => (
                    <MatchRow
                      key={m.id}
                      match={m}
                      theme={theme}
                      isFavorite={favoriteMatchIds.includes(m.id)}
                      showOdds={filterMode === 'iddaa'}
                      couponSlip={couponSlip}
                      onPress={() => router.push(`/match/${m.id}`)}
                      onToggleFavorite={() => toggleFavoriteMatch(m)}
                      onPickOdd={toggleCouponPick}
                    />
                  ))}
              </View>
            );
          })
        )}

        {apiWarning ? (
          <View style={[styles.footerInfo, { paddingHorizontal: 14 }]}>
            <Text style={[styles.footerText, { color: theme.orange, textAlign: 'center' }]}>
              ⚠ {apiWarning}
            </Text>
          </View>
        ) : null}

        {lastUpdatedText ? (
          <View style={styles.footerInfo}>
            <Text style={[styles.footerText, { color: theme.textMuted }, TabularNum]}>
              Kaynak: {activeSourceLabel} · Son veri: {lastUpdatedText}
            </Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: 12,
  },
  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  brandWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  liveBeacon: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  brandText: {
    color: '#FFFFFF',
    fontSize: 19,
    fontWeight: '900',
    letterSpacing: 0.4,
  },
  brandSub: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.6,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  headerIconBtn: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 8,
    marginBottom: 8,
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: 13.5,
  },
  sportTabs: {
    flexDirection: 'row',
  },
  sportTab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingVertical: 9,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  sportTabText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 7,
    gap: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  filterBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 6,
  },
  tinyLiveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  filterText: {
    fontSize: 11.5,
    fontWeight: '800',
  },
  dateBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dateArrow: {
    padding: 4,
  },
  dateCenter: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dateLabel: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  listContent: {
    paddingBottom: 110,
  },
  leagueSection: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  leagueBand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  leagueFlag: {
    fontSize: 14,
  },
  leagueName: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  standingsShortcut: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    borderWidth: 1,
    marginRight: 4,
  },
  standingsShortcutText: {
    fontSize: 10,
    fontWeight: '800',
  },
  stateBox: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 10,
  },
  stateCard: {
    margin: 16,
    borderRadius: 10,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  stateTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  stateText: {
    fontSize: 12.5,
    textAlign: 'center',
  },
  retryBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 8,
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontSize: 12.5,
    fontWeight: '800',
  },
  footerInfo: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 10.5,
    fontWeight: '600',
  },
});
