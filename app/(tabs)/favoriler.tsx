import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MatchRow } from '../../src/components/MatchRow';
import { TeamBadge } from '../../src/components/TeamBadge';
import { TEAMS } from '../../src/data/seedData';
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors, Radius } from '../../src/theme/tokens';

const FEATURED_TEAMS = [
  TEAMS.gs,
  TEAMS.fb,
  TEAMS.bjk,
  TEAMS.ts,
  TEAMS.fbb,
  TEAMS.efe,
  TEAMS.rm,
  TEAMS.ars,
];

export default function FavorilerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const matches = useTribunStore((s) => s.matches);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const favoriteTeamIds = useTribunStore((s) => s.favoriteTeamIds);
  const notificationPrefs = useTribunStore((s) => s.notificationPrefs);

  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const toggleFavoriteTeam = useTribunStore((s) => s.toggleFavoriteTeam);
  const updateNotificationPrefs = useTribunStore((s) => s.updateNotificationPrefs);
  const triggerDemoGoal = useTribunStore((s) => s.triggerDemoGoal);

  const favMatches = useMemo(() => {
    return matches.filter(
      (m) =>
        favoriteMatchIds.includes(m.id) ||
        favoriteTeamIds.includes(m.home.id) ||
        favoriteTeamIds.includes(m.away.id)
    );
  }, [matches, favoriteMatchIds, favoriteTeamIds]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Favorilerim</Text>
          <Text style={styles.subtitle}>Takip ettiğin takımlar ve anlık gol bildirimleri</Text>
        </View>
        <Pressable
          onPress={() => triggerDemoGoal(favMatches[0]?.id ?? 'sl-gs-fb')}
          style={styles.testBtn}
        >
          <Ionicons name="notifications" size={14} color={Colors.accentBright} />
          <Text style={styles.testBtnText}>Bildirim Testi</Text>
        </Pressable>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Followed Teams Selector */}
        <Text style={styles.sectionTitle}>Takım Takibi</Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.teamCarousel}
        >
          {FEATURED_TEAMS.map((team) => {
            const followed = favoriteTeamIds.includes(team.id);
            return (
              <Pressable
                key={team.id}
                onPress={() => toggleFavoriteTeam(team.id)}
                style={[styles.teamChip, followed && styles.teamChipActive]}
              >
                <TeamBadge team={team} size={34} />
                <Text style={styles.teamChipName} numberOfLines={1}>
                  {team.name}
                </Text>
                <View style={[styles.followBadge, followed && styles.followBadgeActive]}>
                  <Text style={[styles.followText, followed && styles.followTextActive]}>
                    {followed ? 'Takipte ✓' : '+ Takip Et'}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Starred Matches */}
        <Text style={styles.sectionTitle}>Takipteki Maçlar ({favMatches.length})</Text>
        {favMatches.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons name="star-outline" size={32} color={Colors.textMuted} />
            <Text style={styles.emptyTitle}>Henüz favori maçın yok</Text>
            <Text style={styles.emptySub}>
              Canlı sekmesindeki yıldız ikonuna dokunarak maçları buraya sabitleyebilirsin.
            </Text>
          </View>
        ) : (
          <View style={styles.card}>
            {favMatches.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                isFavorite={favoriteMatchIds.includes(m.id)}
                onPress={() => router.push(`/match/${m.id}`)}
                onToggleFavorite={() => toggleFavoriteMatch(m.id)}
              />
            ))}
          </View>
        )}

        {/* iOS Notification Settings */}
        <Text style={styles.sectionTitle}>Anlık Bildirim Ayarları (iOS)</Text>
        <View style={styles.settingsCard}>
          {[
            {
              key: 'goals' as const,
              label: 'Gol & Kritik Sayı Bildirimleri',
              sub: 'Gol olduğunda üst banner ve sesli uyarı göster',
            },
            {
              key: 'cards' as const,
              label: 'Kırmızı Kart & Penaltı',
              sub: 'Maçın kaderini değiştiren anlarda uyar',
            },
            {
              key: 'kickoff' as const,
              label: 'Maç Başlangıç Hatırlatıcı',
              sub: 'Başlama düdüğünden 15 dk önce bildir',
            },
            {
              key: 'favoritesOnly' as const,
              label: 'Sadece Favori Takım / Maçlar',
              sub: 'Diğer canlı maçların bildirimlerini sessize al',
            },
            {
              key: 'hapticsEnabled' as const,
              label: 'iOS Dokunsal Titreşim (Haptics)',
              sub: 'Gol, kupon ve sekme geçişlerinde ince titreşim',
            },
          ].map((item, idx) => (
            <View
              key={item.key}
              style={[styles.settingRow, idx > 0 && styles.settingRowBorder]}
            >
              <View style={{ flex: 1, paddingRight: 12 }}>
                <Text style={styles.settingLabel}>{item.label}</Text>
                <Text style={styles.settingSub}>{item.sub}</Text>
              </View>
              <Switch
                value={notificationPrefs[item.key]}
                onValueChange={(v) => updateNotificationPrefs({ [item.key]: v })}
                trackColor={{ false: '#263248', true: Colors.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          ))}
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
  testBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.accentSoft,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  testBtnText: {
    color: Colors.accentBright,
    fontSize: 11,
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
  sectionTitle: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '800',
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginTop: 4,
  },
  teamCarousel: {
    gap: 10,
    paddingBottom: 4,
  },
  teamChip: {
    width: 112,
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 12,
    alignItems: 'center',
    gap: 7,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  teamChipActive: {
    borderColor: Colors.gold,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
  },
  teamChipName: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '700',
    textAlign: 'center',
  },
  followBadge: {
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  followBadgeActive: {
    backgroundColor: Colors.gold,
  },
  followText: {
    color: Colors.textSecondary,
    fontSize: 10,
    fontWeight: '800',
  },
  followTextActive: {
    color: '#04130C',
  },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 24,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 14.5,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textSecondary,
    fontSize: 12,
    textAlign: 'center',
  },
  settingsCard: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 13,
  },
  settingRowBorder: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  settingLabel: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  settingSub: {
    color: Colors.textMuted,
    fontSize: 11.5,
    marginTop: 2,
  },
});
