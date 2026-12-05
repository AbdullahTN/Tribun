import { Ionicons } from '@expo/vector-icons';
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
import {
  ApiKeyConfig,
  ApiProviderId,
  ApiTestResult,
  testApiConnection,
} from '../../src/services/sportsProvider';
import { useTribunStore } from '../../src/store/useTribunStore';
import { getTheme, TabularNum } from '../../src/theme/mackolikTheme';

export default function ProfilScreen() {
  const insets = useSafeAreaInsets();
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const toggleTheme = useTribunStore((s) => s.toggleTheme);
  const forumUsername = useTribunStore((s) => s.forumUsername);
  const setForumUsername = useTribunStore((s) => s.setForumUsername);
  const userPoints = useTribunStore((s) => s.userPoints);
  const predictions = useTribunStore((s) => s.predictions);
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const apiConfig = useTribunStore((s) => s.apiConfig);
  const activeSourceLabel = useTribunStore((s) => s.activeSourceLabel);
  const lastUpdatedText = useTribunStore((s) => s.lastUpdatedText);
  const isRefreshing = useTribunStore((s) => s.isRefreshing);
  const updateApiConfig = useTribunStore((s) => s.updateApiConfig);
  const loadMatches = useTribunStore((s) => s.loadMatches);

  const [nameDraft, setNameDraft] = useState(forumUsername);
  const [afKeyDraft, setAfKeyDraft] = useState(apiConfig.apiFootballKey);
  const [fdKeyDraft, setFdKeyDraft] = useState(apiConfig.footballDataKey);
  const [showKey, setShowKey] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ApiTestResult | null>(null);

  const predCount = Object.keys(predictions).length;

  const buildDraftConfig = (overrideProvider?: ApiProviderId): ApiKeyConfig => ({
    ...apiConfig,
    provider: overrideProvider ?? apiConfig.provider,
    apiFootballKey: afKeyDraft.trim(),
    footballDataKey: fdKeyDraft.trim(),
  });

  const handleSelectProvider = (provider: ApiProviderId) => {
    setTestResult(null);
    updateApiConfig({ provider });
  };

  const handleTest = async () => {
    setIsTesting(true);
    setTestResult(null);
    const res = await testApiConnection(buildDraftConfig());
    setTestResult(res);
    setIsTesting(false);
  };

  const handleSaveAndSync = async () => {
    const draft = buildDraftConfig();
    updateApiConfig({
      apiFootballKey: draft.apiFootballKey,
      footballDataKey: draft.footballDataKey,
    });
    await loadMatches();
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.bg }]}>
      <View style={[styles.header, { backgroundColor: theme.headerBg, paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>Tribün & API Ayarları</Text>
        <Text style={[styles.headerSub, { color: theme.headerMuted }]}>
          Aktif kaynak: {activeSourceLabel}
        </Text>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* KPI Strip */}
        <View style={styles.kpiRow}>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.green }, TabularNum]}>{userPoints}</Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Tahmin Puanı</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.blue }, TabularNum]}>{predCount}</Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Skor Tahmini</Text>
          </View>
          <View style={[styles.kpiCard, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.kpiVal, { color: theme.yellow }, TabularNum]}>
              {favoriteMatchIds.length}
            </Text>
            <Text style={[styles.kpiLbl, { color: theme.textSecondary }]}>Favori Maç</Text>
          </View>
        </View>

        {/* Forum Nickname Card */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.textPrimary }]}>
            Canlı Forum Kullanıcı Adı
          </Text>
          <View style={styles.nameRow}>
            <TextInput
              value={nameDraft}
              onChangeText={setNameDraft}
              placeholder="Forum adın..."
              placeholderTextColor={theme.textMuted}
              style={[
                styles.nameInput,
                {
                  backgroundColor: theme.surfaceAlt,
                  borderColor: theme.borderStrong,
                  color: theme.textPrimary,
                },
              ]}
            />
            <Pressable
              onPress={() => setForumUsername(nameDraft)}
              style={[styles.saveNameBtn, { backgroundColor: theme.headerBg }]}
            >
              <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '800' }}>Kaydet</Text>
            </Pressable>
          </View>
        </View>

        {/* REAL API KEY MANAGEMENT CARD */}
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.cardHeader}>
            <Ionicons name="key-outline" size={18} color={theme.green} />
            <Text style={[styles.cardTitle, { color: theme.textPrimary, marginBottom: 0 }]}>
              Gerçek API Anahtarı Sistemi
            </Text>
          </View>
          <Text style={{ color: theme.textSecondary, fontSize: 12, lineHeight: 17, marginTop: 6 }}>
            Kendi API-Football (TFF 1. Lig, Türkiye Kupası ve tüm dünya ligleri) veya
            football-data.org anahtarını bağlayabilir, test edip anında kullanabilirsin.
          </Text>

          <View style={styles.provRow}>
            {[
              { id: 'espn' as const, label: 'Ücretsiz (ESPN)' },
              { id: 'api-football' as const, label: 'API-Football' },
              { id: 'football-data' as const, label: 'football-data' },
            ].map((p) => {
              const active = apiConfig.provider === p.id;
              return (
                <Pressable
                  key={p.id}
                  onPress={() => handleSelectProvider(p.id)}
                  style={[
                    styles.provBtn,
                    {
                      backgroundColor: active ? theme.headerBg : theme.surfaceAlt,
                      borderColor: active ? theme.headerBg : theme.borderStrong,
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    style={[styles.provText, { color: active ? '#FFFFFF' : theme.textSecondary }]}
                  >
                    {p.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {apiConfig.provider === 'api-football' && (
            <View style={styles.keyBox}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>Bağlantı Tipi</Text>
              <View style={styles.modeRow}>
                {[
                  { id: 'direct' as const, label: 'API-Sports (Direct)' },
                  { id: 'rapidapi' as const, label: 'RapidAPI' },
                ].map((m) => {
                  const active = apiConfig.apiFootballMode === m.id;
                  return (
                    <Pressable
                      key={m.id}
                      onPress={() => updateApiConfig({ apiFootballMode: m.id })}
                      style={[
                        styles.modeBtn,
                        {
                          backgroundColor: active ? theme.greenSoft : theme.surfaceAlt,
                          borderColor: active ? theme.green : theme.borderStrong,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: active ? theme.green : theme.textSecondary,
                          fontSize: 11.5,
                          fontWeight: '800',
                        }}
                      >
                        {m.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <Text style={[styles.fieldLabel, { color: theme.textSecondary, marginTop: 10 }]}>
                {apiConfig.apiFootballMode === 'rapidapi'
                  ? 'RapidAPI Key (x-rapidapi-key)'
                  : 'API-Sports Key (x-apisports-key)'}
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
                ]}
              >
                <TextInput
                  value={afKeyDraft}
                  onChangeText={setAfKeyDraft}
                  placeholder="API-Football anahtarını yapıştır..."
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { color: theme.textPrimary }]}
                />
                <Pressable onPress={() => setShowKey((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showKey ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={theme.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          )}

          {apiConfig.provider === 'football-data' && (
            <View style={styles.keyBox}>
              <Text style={[styles.fieldLabel, { color: theme.textSecondary }]}>
                football-data.org v4 Token (X-Auth-Token)
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
                ]}
              >
                <TextInput
                  value={fdKeyDraft}
                  onChangeText={setFdKeyDraft}
                  placeholder="X-Auth-Token anahtarını yapıştır..."
                  placeholderTextColor={theme.textMuted}
                  secureTextEntry={!showKey}
                  autoCapitalize="none"
                  autoCorrect={false}
                  style={[styles.input, { color: theme.textPrimary }]}
                />
                <Pressable onPress={() => setShowKey((v) => !v)} hitSlop={8}>
                  <Ionicons
                    name={showKey ? 'eye-off-outline' : 'eye-outline'}
                    size={18}
                    color={theme.textMuted}
                  />
                </Pressable>
              </View>
            </View>
          )}

          <View
            style={[
              styles.row,
              {
                marginTop: 12,
                paddingTop: 10,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: theme.border,
              },
            ]}
          >
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '700' }}>
                Otomatik Ücretsiz Yedek (Fallback)
              </Text>
              <Text style={{ color: theme.textMuted, fontSize: 11 }}>
                Günlük kota dolarsa veya hata olursa ESPN canlı akışına otomatik geçer
              </Text>
            </View>
            <Switch
              value={apiConfig.autoFallbackToFree}
              onValueChange={(v) => updateApiConfig({ autoFallbackToFree: v })}
              trackColor={{ false: theme.borderStrong, true: theme.green }}
              thumbColor="#FFFFFF"
            />
          </View>

          <View style={styles.btnRow}>
            <Pressable
              onPress={handleTest}
              disabled={isTesting}
              style={[
                styles.secondaryBtn,
                { backgroundColor: theme.surfaceAlt, borderColor: theme.borderStrong },
              ]}
            >
              {isTesting ? (
                <ActivityIndicator size="small" color={theme.green} />
              ) : (
                <>
                  <Ionicons name="pulse-outline" size={16} color={theme.textPrimary} />
                  <Text style={{ color: theme.textPrimary, fontSize: 12.5, fontWeight: '800' }}>
                    Anahtarı Test Et
                  </Text>
                </>
              )}
            </Pressable>

            <Pressable
              onPress={handleSaveAndSync}
              disabled={isRefreshing}
              style={[styles.primaryBtn, { backgroundColor: theme.green }]}
            >
              {isRefreshing ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
                  <Text style={{ color: '#FFFFFF', fontSize: 12.5, fontWeight: '900' }}>
                    Kaydet & Çek
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          {testResult && (
            <View
              style={[
                styles.resultBox,
                {
                  backgroundColor: testResult.ok ? theme.greenSoft : theme.redSoft,
                  borderColor: testResult.ok ? theme.green : theme.red,
                },
              ]}
            >
              <Text
                style={{
                  color: testResult.ok ? theme.green : theme.red,
                  fontSize: 12,
                  fontWeight: '800',
                }}
              >
                {testResult.ok ? '✓ ' : '✕ '}
                {testResult.message}
              </Text>
              {testResult.quotaInfo ? (
                <Text
                  style={[
                    { color: theme.textPrimary, fontSize: 11.5, marginTop: 3, fontWeight: '700' },
                    TabularNum,
                  ]}
                >
                  {testResult.quotaInfo}
                </Text>
              ) : null}
            </View>
          )}

          {lastUpdatedText ? (
            <Text style={[{ color: theme.textMuted, fontSize: 11, marginTop: 10 }, TabularNum]}>
              Son senkronizasyon: {lastUpdatedText}
            </Text>
          ) : null}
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
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { paddingHorizontal: 14, paddingBottom: 12 },
  headerTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '900' },
  headerSub: { fontSize: 11.5, marginTop: 2 },
  content: { padding: 12, paddingBottom: 90, gap: 12 },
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
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  cardTitle: { fontSize: 14.5, fontWeight: '900', marginBottom: 10 },
  nameRow: { flexDirection: 'row', gap: 8 },
  nameInput: {
    flex: 1,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
  },
  saveNameBtn: {
    paddingHorizontal: 14,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  provRow: { flexDirection: 'row', gap: 6, marginTop: 12 },
  provBtn: {
    flex: 1,
    paddingVertical: 9,
    paddingHorizontal: 4,
    borderRadius: 7,
    borderWidth: 1,
    alignItems: 'center',
  },
  provText: { fontSize: 11.5, fontWeight: '800' },
  keyBox: { marginTop: 12 },
  fieldLabel: { fontSize: 11.5, fontWeight: '700', marginBottom: 5 },
  modeRow: { flexDirection: 'row', gap: 6 },
  modeBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 6,
    borderWidth: 1,
    alignItems: 'center',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  input: { flex: 1, fontSize: 13 },
  row: { flexDirection: 'row', alignItems: 'center' },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  secondaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 8,
    borderWidth: 1,
  },
  primaryBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    borderRadius: 8,
  },
  resultBox: {
    marginTop: 10,
    padding: 10,
    borderRadius: 8,
    borderWidth: 1,
  },
});
