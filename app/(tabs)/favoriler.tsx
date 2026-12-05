import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MatchRow } from '../../src/components/MatchRow';
import { TeamBadge } from '../../src/components/TeamBadge';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme } from '../../src/theme/mackolikTheme';

export default function FavorilerScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const matches = useTribunStore((s) => s.matches);
  const matchCache = useTribunStore((s) => s.matchCache);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const favoriteTeams = useTribunStore((s) => s.favoriteTeams);
  const notificationPrefs = useTribunStore((s) => s.notificationPrefs);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const toggleFavoriteTeam = useTribunStore((s) => s.toggleFavoriteTeam);
  const updateNotificationPrefs = useTribunStore((s) => s.updateNotificationPrefs);

  const favMatches = useMemo(() => {
    const byId = new Map<string, (typeof matches)[number]>();
    matches.forEach((m) => {
      const isFav =
        favoriteMatchIds.includes(m.id) ||
        favoriteTeams.some((t) => t.id === m.home.id || t.id === m.away.id);
      if (isFav) byId.set(m.id, m);
    });
    favoriteMatchIds.forEach((id) => {
      if (!byId.has(id) && matchCache[id]) {
        byId.set(id, matchCache[id]);
      }
    });
    return Array.from(byId.values());
  }, [matches, matchCache, favoriteMatchIds, favoriteTeams]);

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Favorilerim</Text>
        <Text style={[styles.headerSub, { color: theme.headerMuted }]}>
          Yıldızladığın maçlar ve takip ettiğin kulüpler
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Followed Teams */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          TAKİP EDİLEN TAKIMLAR ({favoriteTeams.length})
        </Text>
        {favoriteTeams.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={{ color: theme.textSecondary, fontSize: 12.5, textAlign: 'center' }}>
              Herhangi bir maçın detayına girip takım armasına dokunarak o takımı takibe alabilirsin.
            </Text>
          </View>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.teamRow}>
            {favoriteTeams.map((team) => (
              <Pressable
                key={team.id}
                onPress={() => toggleFavoriteTeam(team)}
                style={[styles.teamChip, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <TeamBadge team={team} size={30} />
                <Text numberOfLines={1} style={[styles.teamName, { color: theme.textPrimary }]}>
                  {team.name}
                </Text>
                <Text style={{ color: theme.red, fontSize: 10.5, fontWeight: '700' }}>Kaldır</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {/* Favorite Matches */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          FAVORİ MAÇLAR ({favMatches.length})
        </Text>
        {favMatches.length === 0 ? (
          <View style={[styles.emptyCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Ionicons name="star-outline" size={30} color={theme.textMuted} />
            <Text style={{ color: theme.textPrimary, fontWeight: '800', fontSize: 14 }}>
              Henüz favori maçın yok
            </Text>
            <Text style={{ color: theme.textSecondary, fontSize: 12, textAlign: 'center' }}>
              Canlı Skor ekranındaki yıldız ikonuna dokunarak maçları buraya ekleyebilirsin.
            </Text>
          </View>
        ) : (
          <View style={[styles.listCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            {favMatches.map((m) => (
              <MatchRow
                key={m.id}
                match={m}
                theme={theme}
                isFavorite={favoriteMatchIds.includes(m.id)}
                onPress={() => router.push(`/match/${m.id}`)}
                onToggleFavorite={() => toggleFavoriteMatch(m)}
              />
            ))}
          </View>
        )}

        {/* Alert Preferences */}
        <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
          CANLI BİLDİRİM AYARLARI
        </Text>
        <View style={[styles.settingsCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          {[
            {
              key: 'goals' as const,
              title: 'Canlı Gol Uyarıları',
              sub: 'Canlı skor değiştiğinde üstten gol bandı göster',
            },
            {
              key: 'favoritesOnly' as const,
              title: 'Sadece Favori Maçlar',
              sub: 'Yalnızca takip ettiğin maçlarda gol uyarısı ver',
            },
            {
              key: 'hapticsEnabled' as const,
              title: 'iOS Titreşim (Haptics)',
              sub: 'Gol, kupon ve sekme geçişlerinde titreşim',
            },
          ].map((item, idx) => (
            <View
              key={item.key}
              style={[
                styles.settingRow,
                idx > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: theme.border },
              ]}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ color: theme.textPrimary, fontSize: 13, fontWeight: '700' }}>
                  {item.title}
                </Text>
                <Text style={{ color: theme.textMuted, fontSize: 11.5, marginTop: 1 }}>
                  {item.sub}
                </Text>
              </View>
              <Switch
                value={notificationPrefs[item.key]}
                onValueChange={(v) => updateNotificationPrefs({ [item.key]: v })}
                trackColor={{ false: theme.borderStrong, true: theme.green }}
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
  container: { flex: 1 },
  header: { paddingHorizontal: 14, paddingBottom: 12 },
  headerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 11.5, marginTop: 2 },
  content: { padding: 12, paddingBottom: 110, gap: 10 },
  sectionTitle: { fontSize: 11.5, fontWeight: '800', letterSpacing: 0.4, marginTop: 4 },
  teamRow: { gap: 8 },
  teamChip: {
    width: 106,
    borderRadius: 8,
    borderWidth: 1,
    padding: 10,
    alignItems: 'center',
    gap: 6,
  },
  teamName: { fontSize: 11.5, fontWeight: '800', textAlign: 'center' },
  emptyCard: {
    borderRadius: 8,
    borderWidth: 1,
    padding: 18,
    alignItems: 'center',
    gap: 6,
  },
  listCard: { borderRadius: 8, borderWidth: 1, overflow: 'hidden' },
  settingsCard: { borderRadius: 8, borderWidth: 1, paddingHorizontal: 12 },
  settingRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 11 },
});
