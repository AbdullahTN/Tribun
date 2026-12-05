import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const toggleTheme = useTribunStore((s) => s.toggleTheme);
  const userPoints = useTribunStore((s) => s.userPoints);
  const virtualBalance = useTribunStore((s) => s.virtualBalance);
  const predictions = useTribunStore((s) => s.predictions);
  const placedCoupons = useTribunStore((s) => s.placedCoupons);
  const lastUpdatedText = useTribunStore((s) => s.lastUpdatedText);
  const loadMatches = useTribunStore((s) => s.loadMatches);

  const predCount = Object.keys(predictions).length;

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Tribün Profilim</Text>
        <Text style={[styles.headerSub, { color: theme.headerMuted }]}>
          Maçkolik tarzı gerçek zamanlı skor deneyimi
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* KPI Strip */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.green }, TabularNum]}>{userPoints}</Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Tahmin Puanı</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.yellow }, TabularNum]}>{virtualBalance}</Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Sanal TP</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.blue }, TabularNum]}>
              {predCount}/{placedCoupons.length}
            </Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Tahmin/Kupon</Text>
          </View>
        </View>

        {/* Appearance Card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Görünüm</Text>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={{ color: theme.textPrimary, fontSize: 13.5, fontWeight: '700' }}>
                Koyu Tema
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 11.5 }}>
                Açık mod klasik Maçkolik beyaz/lacivert görünümüdür
              </Text>
            </View>
            <Switch
              value={themeMode === 'dark'}
              onValueChange={toggleTheme}
              trackColor={{ false: theme.borderStrong, true: theme.green }}
              thumbColor="#FFFFFF"
            />
          </View>
        </View>

        {/* Live Data Status */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>Canlı Veri Motoru</Text>
          <Text style={{ color: theme.textSecondary, fontSize: 12.5, lineHeight: 18 }}>
            Trendyol Süper Lig, UEFA Şampiyonlar Ligi, Avrupa Ligi, Premier Lig, La Liga, Serie A,
            Bundesliga, Ligue 1, NBA ve ATP/WTA verileri anahtarsız gerçek zamanlı API’den her 20
            saniyede bir otomatik çekilir.
          </Text>
          {lastUpdatedText ? (
            <Text style={[{ color: theme.textMuted, fontSize: 11.5, marginTop: 8 }, TabularNum]}>
              Son senkronizasyon: {lastUpdatedText}
            </Text>
          ) : null}
          <Pressable
            onPress={() => loadMatches()}
            style={[styles.syncBtn, { backgroundColor: theme.headerBg }]}
          >
            <Ionicons name="refresh" size={16} color="#FFFFFF" />
            <Text style={styles.syncBtnText}>Tüm Canlı Skorları Şimdi Güncelle</Text>
          </Pressable>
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
  content: { padding: 12, paddingBottom: 110, gap: 12 },
  kpiRow: { flexDirection: 'row', gap: 8 },
  kpiCard: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  kpiVal: { fontSize: 18, fontWeight: '900' },
  kpiLbl: { fontSize: 11, fontWeight: '700', marginTop: 2 },
  card: { borderRadius: 8, borderWidth: 1, padding: 14 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center' },
  syncBtn: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 11,
    borderRadius: 8,
  },
  syncBtnText: { color: '#FFFFFF', fontSize: 13, fontWeight: '800' },
});
