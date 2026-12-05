import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TeamBadge } from '../../src/components/TeamBadge';
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors, Radius, TabularNumStyle } from '../../src/theme/tokens';
import { Match, SportType } from '../../src/types/sports';

export default function BultenScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [segment, setSegment] = useState<'bulten' | 'kuponlar'>('bulten');
  const [sportFilter, setSportFilter] = useState<'all' | SportType>('all');

  const matches = useTribunStore((s) => s.matches);
  const couponSlip = useTribunStore((s) => s.couponSlip);
  const placedCoupons = useTribunStore((s) => s.placedCoupons);
  const virtualBalance = useTribunStore((s) => s.virtualBalance);
  const toggleCouponPick = useTribunStore((s) => s.toggleCouponPick);
  const setCouponSheetOpen = useTribunStore((s) => s.setCouponSheetOpen);

  const openMatches = useMemo(() => {
    return matches.filter((m) => {
      if (m.status === 'FT') return false;
      if (sportFilter !== 'all' && m.sport !== sportFilter) return false;
      return true;
    });
  }, [matches, sportFilter]);

  const isSelected = (matchId: string, marketLabel: string, selection: string) =>
    couponSlip.some(
      (p) => p.matchId === matchId && p.marketLabel === marketLabel && p.selection === selection
    );

  const pickOdd = (match: Match, marketLabel: string, selection: string, odd: number) => {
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
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Bülten & Kupon</Text>
          <Text style={styles.subtitle}>Oranlara dokun, sanal kuponunu oluştur</Text>
        </View>
        <Pressable onPress={() => setCouponSheetOpen(true)} style={styles.balancePill}>
          <Ionicons name="wallet" size={15} color={Colors.gold} />
          <Text style={[styles.balanceText, TabularNumStyle]}>{virtualBalance} TP</Text>
        </Pressable>
      </View>

      {/* Segmented Control */}
      <View style={styles.segmented}>
        <Pressable
          onPress={() => setSegment('bulten')}
          style={[styles.segBtn, segment === 'bulten' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, segment === 'bulten' && styles.segTextActive]}>
            Günün Bülteni ({openMatches.length})
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setSegment('kuponlar')}
          style={[styles.segBtn, segment === 'kuponlar' && styles.segBtnActive]}
        >
          <Text style={[styles.segText, segment === 'kuponlar' && styles.segTextActive]}>
            Kuponlarım ({placedCoupons.length})
          </Text>
        </Pressable>
      </View>

      {segment === 'bulten' ? (
        <>
          {/* Sport Filter Chips */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ maxHeight: 42 }}
            contentContainerStyle={styles.filterRow}
          >
            {[
              { key: 'all' as const, label: 'Tümü' },
              { key: 'football' as const, label: '⚽ Futbol' },
              { key: 'basketball' as const, label: '🏀 Basketbol' },
              { key: 'tennis' as const, label: '🎾 Tenis' },
            ].map((item) => {
              const active = sportFilter === item.key;
              return (
                <Pressable
                  key={item.key}
                  onPress={() => setSportFilter(item.key)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <ScrollView
            style={styles.list}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          >
            {openMatches.map((m) => (
              <View key={m.id} style={styles.card}>
                <Pressable
                  onPress={() => router.push(`/match/${m.id}`)}
                  style={styles.cardTop}
                >
                  <Text style={styles.leagueMeta}>
                    {m.leagueFlag} {m.leagueName}
                  </Text>
                  <View
                    style={[
                      styles.clockBadge,
                      m.status === 'LIVE' && { backgroundColor: Colors.liveSoft },
                    ]}
                  >
                    <Text
                      style={[
                        styles.clockText,
                        m.status === 'LIVE' && { color: Colors.live },
                        TabularNumStyle,
                      ]}
                    >
                      {m.clockDisplay}
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() => router.push(`/match/${m.id}`)}
                  style={styles.matchTitleRow}
                >
                  <View style={styles.teamInline}>
                    <TeamBadge team={m.home} size={20} />
                    <Text style={styles.teamLabel} numberOfLines={1}>
                      {m.home.name}
                    </Text>
                  </View>
                  <Text style={[styles.scoreInline, TabularNumStyle]}>
                    {m.status === 'NS' ? 'vs' : `${m.homeScore} - ${m.awayScore}`}
                  </Text>
                  <View style={[styles.teamInline, { justifyContent: 'flex-end' }]}>
                    <Text style={[styles.teamLabel, { textAlign: 'right' }]} numberOfLines={1}>
                      {m.away.name}
                    </Text>
                    <TeamBadge team={m.away} size={20} />
                  </View>
                </Pressable>

                {/* Odds Buttons */}
                <View style={styles.oddsRow}>
                  <Pressable
                    onPress={() => pickOdd(m, 'Maç Sonucu', '1', m.odds.ms1)}
                    style={[
                      styles.oddCell,
                      isSelected(m.id, 'Maç Sonucu', '1') && styles.oddCellActive,
                    ]}
                  >
                    <Text style={styles.oddKey}>MS 1</Text>
                    <Text style={[styles.oddVal, TabularNumStyle]}>
                      {m.odds.ms1.toFixed(2)}
                    </Text>
                  </Pressable>

                  {m.odds.msX !== undefined && (
                    <Pressable
                      onPress={() => pickOdd(m, 'Maç Sonucu', 'X', m.odds.msX!)}
                      style={[
                        styles.oddCell,
                        isSelected(m.id, 'Maç Sonucu', 'X') && styles.oddCellActive,
                      ]}
                    >
                      <Text style={styles.oddKey}>MS X</Text>
                      <Text style={[styles.oddVal, TabularNumStyle]}>
                        {m.odds.msX.toFixed(2)}
                      </Text>
                    </Pressable>
                  )}

                  <Pressable
                    onPress={() => pickOdd(m, 'Maç Sonucu', '2', m.odds.ms2)}
                    style={[
                      styles.oddCell,
                      isSelected(m.id, 'Maç Sonucu', '2') && styles.oddCellActive,
                    ]}
                  >
                    <Text style={styles.oddKey}>MS 2</Text>
                    <Text style={[styles.oddVal, TabularNumStyle]}>
                      {m.odds.ms2.toFixed(2)}
                    </Text>
                  </Pressable>

                  {m.odds.over25 !== undefined && (
                    <Pressable
                      onPress={() => pickOdd(m, '2.5 Alt/Üst', 'ÜST', m.odds.over25!)}
                      style={[
                        styles.oddCell,
                        isSelected(m.id, '2.5 Alt/Üst', 'ÜST') && styles.oddCellActive,
                      ]}
                    >
                      <Text style={styles.oddKey}>2.5 Ü</Text>
                      <Text style={[styles.oddVal, TabularNumStyle]}>
                        {m.odds.over25.toFixed(2)}
                      </Text>
                    </Pressable>
                  )}
                </View>
              </View>
            ))}
          </ScrollView>
        </>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
        >
          {placedCoupons.map((c) => {
            const statusColor =
              c.status === 'WON'
                ? Colors.accentBright
                : c.status === 'LOST'
                  ? Colors.live
                  : Colors.gold;
            const statusText =
              c.status === 'WON' ? 'KAZANDI' : c.status === 'LOST' ? 'KAYBETTİ' : 'BEKLİYOR';

            return (
              <View key={c.id} style={styles.couponHistoryCard}>
                <View style={styles.couponTop}>
                  <View>
                    <Text style={styles.couponId}>{c.id}</Text>
                    <Text style={styles.couponDate}>{c.createdAt}</Text>
                  </View>
                  <View
                    style={[
                      styles.statusPill,
                      { borderColor: statusColor, backgroundColor: 'rgba(255,255,255,0.04)' },
                    ]}
                  >
                    <Text style={[styles.statusPillText, { color: statusColor }]}>
                      {statusText}
                    </Text>
                  </View>
                </View>

                {c.picks.map((p) => (
                  <View key={`${c.id}-${p.matchId}`} style={styles.historyPickRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.historyPickMatch}>{p.matchLabel}</Text>
                      <Text style={styles.historyPickMarket}>
                        {p.marketLabel} · {p.selection}
                      </Text>
                    </View>
                    <Text style={[styles.historyPickOdd, TabularNumStyle]}>
                      {p.odd.toFixed(2)}
                    </Text>
                  </View>
                ))}

                <View style={styles.couponBottom}>
                  <Text style={styles.couponStat}>
                    Tutar: <Text style={styles.couponStatStrong}>{c.stake} TP</Text>
                  </Text>
                  <Text style={styles.couponStat}>
                    Oran: <Text style={styles.couponStatStrong}>{c.totalOdd.toFixed(2)}</Text>
                  </Text>
                  <Text style={styles.couponStat}>
                    Kazanç:{' '}
                    <Text style={[styles.couponStatStrong, { color: Colors.accentBright }]}>
                      {c.potentialReturn} TP
                    </Text>
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}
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
    paddingTop: 10,
    paddingBottom: 12,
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
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.goldSoft,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.4)',
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  balanceText: {
    color: Colors.gold,
    fontSize: 13,
    fontWeight: '900',
  },
  segmented: {
    flexDirection: 'row',
    marginHorizontal: 16,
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
  filterRow: {
    paddingHorizontal: 16,
    gap: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  chip: {
    paddingHorizontal: 13,
    paddingVertical: 6,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chipActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  chipText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  chipTextActive: {
    color: Colors.accentBright,
  },
  list: {
    flex: 1,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingTop: 6,
    paddingBottom: 120,
    gap: 10,
  },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 13,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  cardTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  leagueMeta: {
    color: Colors.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
  clockBadge: {
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.sm,
  },
  clockText: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  matchTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  teamInline: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  teamLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
    flexShrink: 1,
  },
  scoreInline: {
    color: Colors.accentBright,
    fontSize: 13.5,
    fontWeight: '900',
  },
  oddsRow: {
    flexDirection: 'row',
    gap: 7,
  },
  oddCell: {
    flex: 1,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  oddCellActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  oddKey: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  oddVal: {
    color: Colors.gold,
    fontSize: 14,
    fontWeight: '900',
    marginTop: 2,
  },
  couponHistoryCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.border,
    gap: 10,
  },
  couponTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  couponId: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '800',
  },
  couponDate: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  statusPill: {
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  statusPillText: {
    fontSize: 10.5,
    fontWeight: '900',
  },
  historyPickRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  historyPickMatch: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  historyPickMarket: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    marginTop: 2,
  },
  historyPickOdd: {
    color: Colors.gold,
    fontSize: 14,
    fontWeight: '800',
  },
  couponBottom: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderStrong,
  },
  couponStat: {
    color: Colors.textSecondary,
    fontSize: 12,
  },
  couponStatStrong: {
    color: Colors.textPrimary,
    fontWeight: '800',
  },
});
