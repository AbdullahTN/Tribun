import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LEADERBOARD } from '../../src/data/seedData';
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors, Radius, TabularNumStyle } from '../../src/theme/tokens';
import { ApiConfig } from '../../src/types/sports';

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();

  const userPoints = useTribunStore((s) => s.userPoints);
  const virtualBalance = useTribunStore((s) => s.virtualBalance);
  const predictions = useTribunStore((s) => s.predictions);
  const placedCoupons = useTribunStore((s) => s.placedCoupons);
  const apiConfig = useTribunStore((s) => s.apiConfig);
  const dataSourceStatus = useTribunStore((s) => s.dataSourceStatus);
  const isSyncingApi = useTribunStore((s) => s.isSyncingApi);

  const updateApiConfig = useTribunStore((s) => s.updateApiConfig);
  const syncFromApi = useTribunStore((s) => s.syncFromApi);

  const [keyDraft, setKeyDraft] = useState(apiConfig.apiKey);

  const predCount = Object.keys(predictions).length;

  const setProvider = (provider: ApiConfig['provider']) => {
    updateApiConfig({ provider });
  };

  const handleSync = async () => {
    updateApiConfig({ apiKey: keyDraft.trim() });
    await syncFromApi();
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* User Profile Hero Card */}
        <LinearGradient
          colors={['#122B24', '#10182B']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.profileCard}
        >
          <View style={styles.avatarRow}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>TR</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.userName}>Tribün Üyesi</Text>
              <Text style={styles.userRank}>⭐ Haftalık #4 · Süper Lig Uzmanı</Text>
            </View>
          </View>

          <View style={styles.kpiRow}>
            <View style={styles.kpiBox}>
              <Text style={[styles.kpiVal, TabularNumStyle]}>{userPoints}</Text>
              <Text style={styles.kpiLabel}>Tahmin Puanı</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={[styles.kpiVal, { color: Colors.gold }, TabularNumStyle]}>
                {virtualBalance}
              </Text>
              <Text style={styles.kpiLabel}>Sanal TP</Text>
            </View>
            <View style={styles.kpiBox}>
              <Text style={[styles.kpiVal, { color: Colors.blue }, TabularNumStyle]}>
                {predCount} / {placedCoupons.length}
              </Text>
              <Text style={styles.kpiLabel}>Tahmin / Kupon</Text>
            </View>
          </View>
        </LinearGradient>

        {/* Leaderboard */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Haftalık Tahmin Liderleri</Text>
            <Text style={styles.cardTag}>Sezon 1</Text>
          </View>

          {LEADERBOARD.map((row) => {
            const pts = row.isMe ? userPoints : row.points;
            return (
              <View
                key={row.name}
                style={[styles.lbRow, row.isMe && styles.lbRowMe]}
              >
                <Text style={[styles.lbRank, TabularNumStyle]}>{row.rank}</Text>
                <Text style={styles.lbBadge}>{row.badge}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.lbName, row.isMe && { color: Colors.accentBright }]}>
                    {row.name}
                  </Text>
                  <Text style={styles.lbMeta}>
                    İsabet {row.accuracy} · {row.streak} seri
                  </Text>
                </View>
                <Text style={[styles.lbPts, TabularNumStyle]}>{pts} P</Text>
              </View>
            );
          })}
        </View>

        {/* Hybrid Sports API Settings */}
        <View style={styles.card}>
          <View style={styles.cardHead}>
            <Text style={styles.cardTitle}>Hibrit Canlı Veri Kaynağı</Text>
            <Ionicons name="cloud-done-outline" size={18} color={Colors.accentBright} />
          </View>
          <Text style={styles.apiDesc}>
            İstersen ücretsiz API-Football veya football-data.org anahtarını girip gerçek maçları çek,
            istersen canlı simülasyon motoruyla sıfır limit derdi olmadan kullan.
          </Text>

          <View style={styles.providerRow}>
            {[
              { key: 'simulation' as const, label: 'Simülasyon' },
              { key: 'api-football' as const, label: 'API-Football' },
              { key: 'football-data' as const, label: 'football-data' },
            ].map((p) => {
              const active = apiConfig.provider === p.key;
              return (
                <Pressable
                  key={p.key}
                  onPress={() => setProvider(p.key)}
                  style={[styles.provBtn, active && styles.provBtnActive]}
                >
                  <Text style={[styles.provText, active && styles.provTextActive]}>
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {apiConfig.provider !== 'simulation' && (
            <View style={{ marginTop: 10 }}>
              <Text style={styles.inputLabel}>
                {apiConfig.provider === 'api-football'
                  ? 'x-apisports-key (v3.football.api-sports.io)'
                  : 'X-Auth-Token (api.football-data.org/v4)'}
              </Text>
              <TextInput
                value={keyDraft}
                onChangeText={setKeyDraft}
                placeholder="API anahtarını buraya yapıştır..."
                placeholderTextColor={Colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                style={styles.apiInput}
              />
            </View>
          )}

          <View style={styles.simToggleRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.simToggleLabel}>Canlı Simülasyon Akışı</Text>
              <Text style={styles.simToggleSub}>
                Dakikaları, golleri ve basket/tenis skorlarını canlı ilerletir
              </Text>
            </View>
            <Switch
              value={apiConfig.simulationEnabled}
              onValueChange={(v) => updateApiConfig({ simulationEnabled: v })}
              trackColor={{ false: '#263248', true: Colors.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <Pressable
            onPress={handleSync}
            disabled={isSyncingApi}
            style={({ pressed }) => [styles.syncBtn, pressed && { opacity: 0.85 }]}
          >
            {isSyncingApi ? (
              <ActivityIndicator size="small" color="#04130C" />
            ) : (
              <>
                <Ionicons name="refresh" size={16} color="#04130C" />
                <Text style={styles.syncBtnText}>Veri Kaynağını Uygula & Yenile</Text>
              </>
            )}
          </Pressable>

          <View style={styles.statusBox}>
            <Ionicons name="information-circle-outline" size={15} color={Colors.accentBright} />
            <Text style={styles.statusText}>{dataSourceStatus}</Text>
          </View>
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
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 110,
    gap: 14,
  },
  profileCard: {
    borderRadius: Radius.xl,
    padding: 16,
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
    gap: 14,
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  avatar: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: '#04130C',
    fontSize: 18,
    fontWeight: '900',
  },
  userName: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '900',
  },
  userRank: {
    color: Colors.accentBright,
    fontSize: 12,
    fontWeight: '700',
    marginTop: 2,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
  },
  kpiBox: {
    flex: 1,
    backgroundColor: 'rgba(8, 12, 20, 0.55)',
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.border,
  },
  kpiVal: {
    color: Colors.accentBright,
    fontSize: 17,
    fontWeight: '900',
  },
  kpiLabel: {
    color: Colors.textSecondary,
    fontSize: 10.5,
    fontWeight: '600',
    marginTop: 2,
  },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontSize: 15.5,
    fontWeight: '800',
  },
  cardTag: {
    color: Colors.gold,
    fontSize: 11,
    fontWeight: '800',
    backgroundColor: Colors.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: Radius.full,
  },
  lbRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  lbRowMe: {
    backgroundColor: 'rgba(16, 185, 129, 0.08)',
    marginHorizontal: -15,
    paddingHorizontal: 15,
  },
  lbRank: {
    width: 20,
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '800',
    textAlign: 'center',
  },
  lbBadge: {
    fontSize: 16,
  },
  lbName: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '700',
  },
  lbMeta: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  lbPts: {
    color: Colors.gold,
    fontSize: 14,
    fontWeight: '900',
  },
  apiDesc: {
    color: Colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginBottom: 12,
  },
  providerRow: {
    flexDirection: 'row',
    gap: 6,
  },
  provBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
    alignItems: 'center',
  },
  provBtnActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  provText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '700',
  },
  provTextActive: {
    color: Colors.accentBright,
    fontWeight: '800',
  },
  inputLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  apiInput: {
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: Colors.textPrimary,
    fontSize: 13,
  },
  simToggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 14,
    paddingTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  simToggleLabel: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  simToggleSub: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  syncBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: 12,
    marginTop: 14,
  },
  syncBtnText: {
    color: '#04130C',
    fontSize: 13.5,
    fontWeight: '900',
  },
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    padding: 10,
    marginTop: 10,
  },
  statusText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    flex: 1,
  },
});
