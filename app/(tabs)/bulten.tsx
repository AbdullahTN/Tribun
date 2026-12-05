import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MatchRow } from '../../src/components/MatchRow';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';

export default function IddaaBultenScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [tab, setTab] = useState<'bulten' | 'kuponlar'>('bulten');

  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const matches = useTribunStore((s) => s.matches);
  const isRefreshing = useTribunStore((s) => s.isRefreshing);
  const loadMatches = useTribunStore((s) => s.loadMatches);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const couponSlip = useTribunStore((s) => s.couponSlip);
  const placedCoupons = useTribunStore((s) => s.placedCoupons);
  const virtualBalance = useTribunStore((s) => s.virtualBalance);
  const toggleCouponPick = useTribunStore((s) => s.toggleCouponPick);
  const setCouponSheetOpen = useTribunStore((s) => s.setCouponSheetOpen);

  const matchesWithOdds = useMemo(
    () => matches.filter((m) => m.odds && (m.odds.ms1 || m.odds.ms2 || m.odds.overOdd)),
    [matches]
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 10 }]}>
        <View style={styles.headerRow}>
          <View>
            <Text style={styles.headerTitle}>İddaa Bülteni</Text>
            <Text style={[styles.headerSub, { color: theme.headerMuted }]}>
              Gerçek maç oranlarıyla sanal kupon oluştur
            </Text>
          </View>
          <Pressable
            onPress={() => setCouponSheetOpen(true)}
            style={[styles.balancePill, { backgroundColor: theme.headerSurface }]}
          >
            <Ionicons name="wallet-outline" size={14} color={theme.yellow} />
            <Text style={[styles.balanceText, TabularNum]}>{virtualBalance} TP</Text>
          </Pressable>
        </View>

        <View style={styles.tabRow}>
          <Pressable
            onPress={() => setTab('bulten')}
            style={[
              styles.tabBtn,
              tab === 'bulten' && { borderBottomColor: theme.green, borderBottomWidth: 3 },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === 'bulten' ? '#FFFFFF' : theme.headerMuted },
              ]}
            >
              ORANLI MAÇLAR ({matchesWithOdds.length})
            </Text>
          </Pressable>
          <Pressable
            onPress={() => setTab('kuponlar')}
            style={[
              styles.tabBtn,
              tab === 'kuponlar' && { borderBottomColor: theme.green, borderBottomWidth: 3 },
            ]}
          >
            <Text
              style={[
                styles.tabText,
                { color: tab === 'kuponlar' ? '#FFFFFF' : theme.headerMuted },
              ]}
            >
              KUPONLARIM ({placedCoupons.length})
            </Text>
          </Pressable>
        </View>
      </View>

      {tab === 'bulten' ? (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingBottom: 120 }}
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadMatches()}
              tintColor={theme.green}
            />
          }
        >
          {matchesWithOdds.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="receipt-outline" size={32} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Seçili tarihte açık oranlı maç yok
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                Canlı Skor sekmesinden bugünün veya yarının maçlarına geçerek açık oranları görebilirsin.
              </Text>
            </View>
          ) : (
            matchesWithOdds.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                theme={theme}
                isFavorite={favoriteMatchIds.includes(m.id)}
                showOdds
                couponSlip={couponSlip}
                onPress={() => router.push(`/match/${m.id}`)}
                onToggleFavorite={() => toggleFavoriteMatch(m)}
                onPickOdd={toggleCouponPick}
              />
            ))
          )}
        </ScrollView>
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={styles.couponList}
        >
          {placedCoupons.length === 0 ? (
            <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Ionicons name="ticket-outline" size={32} color={theme.textMuted} />
              <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                Henüz onaylanmış kuponun yok
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                Oranlı maçlara dokunarak sanal kuponunu hemen oluşturabilirsin.
              </Text>
            </View>
          ) : (
            placedCoupons.map((c) => (
              <View
                key={c.id}
                style={[styles.couponCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={styles.couponTop}>
                  <View>
                    <Text style={[styles.couponId, { color: theme.textPrimary }]}>{c.id}</Text>
                    <Text style={{ color: theme.textMuted, fontSize: 11 }}>{c.createdAt}</Text>
                  </View>
                  <View style={[styles.statusBadge, { backgroundColor: theme.yellowSoft }]}>
                    <Text style={{ color: theme.yellow, fontSize: 10.5, fontWeight: '900' }}>
                      {c.status === 'WON' ? 'KAZANDI' : c.status === 'LOST' ? 'KAYBETTİ' : 'BEKLİYOR'}
                    </Text>
                  </View>
                </View>

                {c.picks.map((p) => (
                  <View
                    key={`${c.id}-${p.matchId}`}
                    style={[styles.pickRow, { borderTopColor: theme.border }]}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={[styles.pickMatch, { color: theme.textPrimary }]}>
                        {p.matchLabel}
                      </Text>
                      <Text style={{ color: theme.textSecondary, fontSize: 11.5 }}>
                        {p.marketLabel} · {p.selection}
                      </Text>
                    </View>
                    <Text style={[styles.pickOdd, { color: theme.green }, TabularNum]}>
                      {p.odd.toFixed(2)}
                    </Text>
                  </View>
                ))}

                <View style={[styles.couponBottom, { borderTopColor: theme.border }]}>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    Tutar: <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{c.stake} TP</Text>
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    Oran: <Text style={{ color: theme.textPrimary, fontWeight: '800' }}>{c.totalOdd.toFixed(2)}</Text>
                  </Text>
                  <Text style={{ color: theme.textSecondary, fontSize: 12 }}>
                    Kazanç:{' '}
                    <Text style={{ color: theme.green, fontWeight: '900' }}>{c.potentialReturn} TP</Text>
                  </Text>
                </View>
              </View>
            ))
          )}
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 14 },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  headerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 11.5, marginTop: 2 },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  balanceText: { color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' },
  tabRow: { flexDirection: 'row' },
  tabBtn: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  tabText: { fontSize: 11.5, fontWeight: '800' },
  emptyCard: {
    margin: 14,
    borderRadius: 10,
    borderWidth: 1,
    padding: 24,
    alignItems: 'center',
    gap: 8,
  },
  emptyTitle: { fontSize: 14.5, fontWeight: '800' },
  emptySub: { fontSize: 12, textAlign: 'center' },
  couponList: { padding: 12, paddingBottom: 120, gap: 10 },
  couponCard: { borderRadius: 10, borderWidth: 1, padding: 13, gap: 8 },
  couponTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  couponId: { fontSize: 14, fontWeight: '900' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 3, borderRadius: 6 },
  pickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  pickMatch: { fontSize: 12.5, fontWeight: '700' },
  pickOdd: { fontSize: 13.5, fontWeight: '900' },
  couponBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
