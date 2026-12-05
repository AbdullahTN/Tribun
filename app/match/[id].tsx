import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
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
import { useTribunStore } from '../../src/store/useTribunStore';
import { Colors, Radius, TabularNumStyle } from '../../src/theme/tokens';
import { MatchEvent } from '../../src/types/sports';

type DetailTab = 'summary' | 'stats' | 'lineups' | 'odds' | 'tribun';

const TABS: { key: DetailTab; label: string }[] = [
  { key: 'summary', label: 'Özet' },
  { key: 'stats', label: 'İstatistik' },
  { key: 'lineups', label: 'Kadro' },
  { key: 'odds', label: 'Oranlar' },
  { key: 'tribun', label: 'Tribün' },
];

function getEventIcon(type: MatchEvent['type']) {
  switch (type) {
    case 'goal':
      return '⚽';
    case 'yellow':
      return '🟨';
    case 'red':
      return '🟥';
    case 'sub':
      return '🔄';
    case 'three_pt':
      return '🏀';
    case 'dunk':
      return '💥';
    case 'ace':
      return '🎾';
    case 'break':
      return '⚡';
  }
}

export default function MatchDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const match = useTribunStore((s) => s.matches.find((m) => m.id === id));
  const favoriteMatchIds = useTribunStore((s) => s.favoriteMatchIds);
  const toggleFavoriteMatch = useTribunStore((s) => s.toggleFavoriteMatch);
  const couponSlip = useTribunStore((s) => s.couponSlip);
  const toggleCouponPick = useTribunStore((s) => s.toggleCouponPick);
  const chatMessages = useTribunStore((s) => s.chatMessages);
  const addChatMessage = useTribunStore((s) => s.addChatMessage);
  const toggleChatLike = useTribunStore((s) => s.toggleChatLike);
  const predictions = useTribunStore((s) => s.predictions);
  const submitPrediction = useTribunStore((s) => s.submitPrediction);

  const [activeTab, setActiveTab] = useState<DetailTab>('summary');
  const [chatText, setChatText] = useState('');
  const [teamTag, setTeamTag] = useState<string | undefined>(undefined);
  const [predHome, setPredHome] = useState(2);
  const [predAway, setPredAway] = useState(1);

  const matchMessages = useMemo(
    () => chatMessages.filter((c) => c.matchId === id),
    [chatMessages, id]
  );

  if (!match) {
    return (
      <View style={[styles.centerFallback, { paddingTop: insets.top }]}>
        <Text style={styles.fallbackText}>Maç bulunamadı.</Text>
        <Pressable onPress={() => router.back()} style={styles.backFallbackBtn}>
          <Text style={styles.backFallbackText}>Geri Dön</Text>
        </Pressable>
      </View>
    );
  }

  const isFav = favoriteMatchIds.includes(match.id);
  const isLive = match.status === 'LIVE';
  const myPred = predictions[match.id];

  const isOddSelected = (marketLabel: string, selection: string) =>
    couponSlip.some(
      (p) =>
        p.matchId === match.id &&
        p.marketLabel === marketLabel &&
        p.selection === selection
    );

  const handlePickOdd = (marketLabel: string, selection: string, odd: number) => {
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
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      {/* Hero iOS Scoreboard */}
      <LinearGradient
        colors={['#132238', '#0A0F1A']}
        style={[styles.hero, { paddingTop: insets.top + 6 }]}
      >
        {/* Top Nav Row */}
        <View style={styles.navBar}>
          <Pressable onPress={() => router.back()} style={styles.navBtn}>
            <Ionicons name="chevron-back" size={22} color={Colors.textPrimary} />
          </Pressable>
          <View style={styles.navCenter}>
            <Text style={styles.navLeague} numberOfLines={1}>
              {match.leagueFlag} {match.leagueName}
            </Text>
            <Text style={styles.navVenue} numberOfLines={1}>
              {match.venue}
            </Text>
          </View>
          <Pressable
            onPress={() => toggleFavoriteMatch(match.id)}
            style={styles.navBtn}
          >
            <Ionicons
              name={isFav ? 'star' : 'star-outline'}
              size={20}
              color={isFav ? Colors.gold : Colors.textPrimary}
            />
          </Pressable>
        </View>

        {/* Teams & Score */}
        <View style={styles.scoreboard}>
          <View style={styles.sbTeam}>
            <TeamBadge team={match.home} size={50} />
            <Text style={styles.sbTeamName} numberOfLines={2}>
              {match.home.name}
            </Text>
            {match.home.form && (
              <View style={styles.formRow}>
                {match.home.form.map((f, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.formDot,
                      f === 'G' && { backgroundColor: Colors.accent },
                      f === 'B' && { backgroundColor: Colors.gold },
                      f === 'M' && { backgroundColor: Colors.live },
                    ]}
                  >
                    <Text style={styles.formChar}>{f}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>

          <View style={styles.sbCenter}>
            <View style={[styles.sbClockPill, isLive && styles.sbClockLive]}>
              {isLive && <View style={styles.liveDot} />}
              <Text style={[styles.sbClockText, isLive && { color: Colors.live }, TabularNumStyle]}>
                {match.clockDisplay}
              </Text>
            </View>
            <Text style={[styles.sbScore, TabularNumStyle]}>
              {match.status === 'NS' ? 'v' : `${match.homeScore} - ${match.awayScore}`}
            </Text>
            {match.referee && (
              <Text style={styles.sbRef} numberOfLines={1}>
                Hakem: {match.referee}
              </Text>
            )}
          </View>

          <View style={styles.sbTeam}>
            <TeamBadge team={match.away} size={50} />
            <Text style={styles.sbTeamName} numberOfLines={2}>
              {match.away.name}
            </Text>
            {match.away.form && (
              <View style={styles.formRow}>
                {match.away.form.map((f, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.formDot,
                      f === 'G' && { backgroundColor: Colors.accent },
                      f === 'B' && { backgroundColor: Colors.gold },
                      f === 'M' && { backgroundColor: Colors.live },
                    ]}
                  >
                    <Text style={styles.formChar}>{f}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        </View>

        {/* Period / Set Breakdown */}
        {match.periodScores && match.periodScores.length > 0 && (
          <View style={styles.periodStrip}>
            {match.periodScores.map((p) => (
              <View key={p.label} style={styles.periodCell}>
                <Text style={styles.periodLabel}>{p.label}</Text>
                <Text style={[styles.periodVal, TabularNumStyle]}>
                  {p.home} - {p.away}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* Section Tabs */}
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
                style={[styles.tabBtn, active && styles.tabBtnActive]}
              >
                <Text style={[styles.tabText, active && styles.tabTextActive]}>
                  {t.label}
                  {t.key === 'tribun' ? ` (${matchMessages.length})` : ''}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </LinearGradient>

      {/* Body Content */}
      <ScrollView
        style={styles.body}
        contentContainerStyle={styles.bodyContent}
        showsVerticalScrollIndicator={false}
      >
        {/* 1. SUMMARY / EVENTS */}
        {activeTab === 'summary' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Maç Olayları</Text>
            {match.events.length === 0 ? (
              <Text style={styles.mutedCenter}>Henüz önemli bir olay kaydedilmedi.</Text>
            ) : (
              match.events.map((ev) => {
                const isHome = ev.side === 'home';
                return (
                  <View key={ev.id} style={styles.eventRow}>
                    <View style={[styles.eventSide, { alignItems: 'flex-end' }]}>
                      {isHome && (
                        <>
                          <Text style={styles.eventPlayer}>
                            {ev.player} {getEventIcon(ev.type)}
                          </Text>
                          {ev.assistOrDetail && (
                            <Text style={styles.eventDetail}>{ev.assistOrDetail}</Text>
                          )}
                        </>
                      )}
                    </View>
                    <View style={styles.minutePill}>
                      <Text style={[styles.minutePillText, TabularNumStyle]}>{ev.minute}</Text>
                    </View>
                    <View style={[styles.eventSide, { alignItems: 'flex-start' }]}>
                      {!isHome && (
                        <>
                          <Text style={styles.eventPlayer}>
                            {getEventIcon(ev.type)} {ev.player}
                          </Text>
                          {ev.assistOrDetail && (
                            <Text style={styles.eventDetail}>{ev.assistOrDetail}</Text>
                          )}
                        </>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* 2. STATS */}
        {activeTab === 'stats' && (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Karşılaştırmalı İstatistikler</Text>
            {match.stats.length === 0 ? (
              <Text style={styles.mutedCenter}>
                Maç başladığında canlı istatistikler otomatik akacaktır.
              </Text>
            ) : (
              match.stats.map((st) => {
                const total = Math.max(0.01, st.home + st.away);
                const homePct = Math.round((st.home / total) * 100);
                const awayPct = 100 - homePct;
                return (
                  <View key={st.label} style={styles.statBlock}>
                    <View style={styles.statTop}>
                      <Text style={[styles.statVal, TabularNumStyle]}>
                        {st.home}
                        {st.suffix ?? ''}
                      </Text>
                      <Text style={styles.statLabel}>{st.label}</Text>
                      <Text style={[styles.statVal, TabularNumStyle]}>
                        {st.away}
                        {st.suffix ?? ''}
                      </Text>
                    </View>
                    <View style={styles.statBarTrack}>
                      <View style={[styles.statBarHome, { width: `${homePct}%` }]} />
                      <View style={[styles.statBarAway, { width: `${awayPct}%` }]} />
                    </View>
                  </View>
                );
              })
            )}
          </View>
        )}

        {/* 3. LINEUPS / 2D PITCH */}
        {activeTab === 'lineups' && (
          <PitchLineup
            home={match.home}
            away={match.away}
            homeLineup={match.homeLineup}
            awayLineup={match.awayLineup}
          />
        )}

        {/* 4. ODDS */}
        {activeTab === 'odds' && (
          <View style={{ gap: 12 }}>
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Maç Sonucu</Text>
              <View style={styles.oddsGrid}>
                <Pressable
                  onPress={() => handlePickOdd('Maç Sonucu', '1', match.odds.ms1)}
                  style={[
                    styles.oddBtn,
                    isOddSelected('Maç Sonucu', '1') && styles.oddBtnSelected,
                  ]}
                >
                  <Text style={styles.oddBtnLabel}>1 ({match.home.shortName})</Text>
                  <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                    {match.odds.ms1.toFixed(2)}
                  </Text>
                </Pressable>

                {match.odds.msX !== undefined && (
                  <Pressable
                    onPress={() => handlePickOdd('Maç Sonucu', 'X', match.odds.msX!)}
                    style={[
                      styles.oddBtn,
                      isOddSelected('Maç Sonucu', 'X') && styles.oddBtnSelected,
                    ]}
                  >
                    <Text style={styles.oddBtnLabel}>Beraberlik</Text>
                    <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                      {match.odds.msX.toFixed(2)}
                    </Text>
                  </Pressable>
                )}

                <Pressable
                  onPress={() => handlePickOdd('Maç Sonucu', '2', match.odds.ms2)}
                  style={[
                    styles.oddBtn,
                    isOddSelected('Maç Sonucu', '2') && styles.oddBtnSelected,
                  ]}
                >
                  <Text style={styles.oddBtnLabel}>2 ({match.away.shortName})</Text>
                  <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                    {match.odds.ms2.toFixed(2)}
                  </Text>
                </Pressable>
              </View>
            </View>

            {match.odds.over25 !== undefined && match.odds.under25 !== undefined && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>2.5 Gol / Toplam Sayı Alt-Üst</Text>
                <View style={styles.oddsGrid}>
                  <Pressable
                    onPress={() => handlePickOdd('2.5 Alt/Üst', 'ALT', match.odds.under25!)}
                    style={[
                      styles.oddBtn,
                      isOddSelected('2.5 Alt/Üst', 'ALT') && styles.oddBtnSelected,
                    ]}
                  >
                    <Text style={styles.oddBtnLabel}>Alt</Text>
                    <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                      {match.odds.under25.toFixed(2)}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handlePickOdd('2.5 Alt/Üst', 'ÜST', match.odds.over25!)}
                    style={[
                      styles.oddBtn,
                      isOddSelected('2.5 Alt/Üst', 'ÜST') && styles.oddBtnSelected,
                    ]}
                  >
                    <Text style={styles.oddBtnLabel}>Üst</Text>
                    <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                      {match.odds.over25.toFixed(2)}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}

            {match.odds.kgVar !== undefined && match.odds.kgYok !== undefined && (
              <View style={styles.card}>
                <Text style={styles.cardTitle}>Karşılıklı Gol (KG)</Text>
                <View style={styles.oddsGrid}>
                  <Pressable
                    onPress={() => handlePickOdd('Karşılıklı Gol', 'VAR', match.odds.kgVar!)}
                    style={[
                      styles.oddBtn,
                      isOddSelected('Karşılıklı Gol', 'VAR') && styles.oddBtnSelected,
                    ]}
                  >
                    <Text style={styles.oddBtnLabel}>KG Var</Text>
                    <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                      {match.odds.kgVar.toFixed(2)}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => handlePickOdd('Karşılıklı Gol', 'YOK', match.odds.kgYok!)}
                    style={[
                      styles.oddBtn,
                      isOddSelected('Karşılıklı Gol', 'YOK') && styles.oddBtnSelected,
                    ]}
                  >
                    <Text style={styles.oddBtnLabel}>KG Yok</Text>
                    <Text style={[styles.oddBtnVal, TabularNumStyle]}>
                      {match.odds.kgYok.toFixed(2)}
                    </Text>
                  </Pressable>
                </View>
              </View>
            )}
          </View>
        )}

        {/* 5. TRIBÜN (PREDICTION + LIVE CHAT) */}
        {activeTab === 'tribun' && (
          <View style={{ gap: 12 }}>
            {/* Score Prediction Widget */}
            <View style={styles.card}>
              <View style={styles.predHeader}>
                <Text style={styles.cardTitle}>Skor Tahmini Yap</Text>
                <Text style={styles.predReward}>+25 TP</Text>
              </View>
              {myPred ? (
                <View style={styles.predDone}>
                  <Ionicons name="checkmark-circle" size={18} color={Colors.accentBright} />
                  <Text style={styles.predDoneText}>
                    Tahminin kaydedildi:{' '}
                    <Text style={{ fontWeight: '900', color: Colors.textPrimary }}>
                      {match.home.shortName} {myPred.homeScore} - {myPred.awayScore}{' '}
                      {match.away.shortName}
                    </Text>
                  </Text>
                </View>
              ) : (
                <>
                  <View style={styles.predSteppers}>
                    <View style={styles.stepperCol}>
                      <Text style={styles.stepperTeam}>{match.home.shortName}</Text>
                      <View style={styles.stepperRow}>
                        <Pressable
                          onPress={() => setPredHome((v) => Math.max(0, v - 1))}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>-</Text>
                        </Pressable>
                        <Text style={[styles.stepVal, TabularNumStyle]}>{predHome}</Text>
                        <Pressable
                          onPress={() => setPredHome((v) => v + 1)}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                    <Text style={styles.predDash}>:</Text>
                    <View style={styles.stepperCol}>
                      <Text style={styles.stepperTeam}>{match.away.shortName}</Text>
                      <View style={styles.stepperRow}>
                        <Pressable
                          onPress={() => setPredAway((v) => Math.max(0, v - 1))}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>-</Text>
                        </Pressable>
                        <Text style={[styles.stepVal, TabularNumStyle]}>{predAway}</Text>
                        <Pressable
                          onPress={() => setPredAway((v) => v + 1)}
                          style={styles.stepBtn}
                        >
                          <Text style={styles.stepBtnText}>+</Text>
                        </Pressable>
                      </View>
                    </View>
                  </View>
                  <Pressable
                    onPress={() => submitPrediction(match.id, predHome, predAway)}
                    style={styles.predSubmitBtn}
                  >
                    <Text style={styles.predSubmitText}>Tahmini Gönder</Text>
                  </Pressable>
                </>
              )}
            </View>

            {/* Live Tribün Chat */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>Canlı Tribün Sohbeti</Text>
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
                      style={[styles.tagChip, active && styles.tagChipActive]}
                    >
                      <Text style={[styles.tagChipText, active && styles.tagChipTextActive]}>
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
                  placeholder="Maç hakkında yorumunu yaz..."
                  placeholderTextColor={Colors.textMuted}
                  style={styles.chatInput}
                />
                <Pressable
                  onPress={() => {
                    if (!chatText.trim()) return;
                    addChatMessage(match.id, chatText, teamTag);
                    setChatText('');
                  }}
                  style={styles.chatSendBtn}
                >
                  <Ionicons name="send" size={16} color="#04130C" />
                </Pressable>
              </View>

              <View style={{ gap: 10, marginTop: 12 }}>
                {matchMessages.length === 0 ? (
                  <Text style={styles.mutedCenter}>
                    İlk yorumu sen yap, tribünü ateşle!
                  </Text>
                ) : (
                  matchMessages.map((msg) => (
                    <View key={msg.id} style={styles.chatBubble}>
                      <View style={styles.chatBubbleTop}>
                        <View style={styles.chatAuthorRow}>
                          <Text style={styles.chatAuthor}>{msg.author}</Text>
                          <Text style={styles.chatBadge}>{msg.badge}</Text>
                          {msg.teamTag && (
                            <View style={styles.chatTeamTag}>
                              <Text style={styles.chatTeamTagText}>{msg.teamTag}</Text>
                            </View>
                          )}
                        </View>
                        <Text style={styles.chatTime}>{msg.timestamp}</Text>
                      </View>
                      <Text style={styles.chatBody}>{msg.text}</Text>
                      <Pressable
                        onPress={() => toggleChatLike(msg.id)}
                        style={styles.likeBtn}
                      >
                        <Ionicons
                          name={msg.likedByMe ? 'heart' : 'heart-outline'}
                          size={14}
                          color={msg.likedByMe ? Colors.live : Colors.textMuted}
                        />
                        <Text
                          style={[
                            styles.likeCount,
                            msg.likedByMe && { color: Colors.live },
                            TabularNumStyle,
                          ]}
                        >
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
  container: {
    flex: 1,
    backgroundColor: Colors.bg,
  },
  centerFallback: {
    flex: 1,
    backgroundColor: Colors.bg,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  fallbackText: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  backFallbackBtn: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
  },
  backFallbackText: {
    color: '#04130C',
    fontWeight: '800',
  },
  hero: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.borderStrong,
  },
  navBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 14,
    paddingBottom: 12,
  },
  navBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  navCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  navLeague: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
  },
  navVenue: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 1,
  },
  scoreboard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  sbTeam: {
    flex: 1,
    alignItems: 'center',
    gap: 7,
  },
  sbTeamName: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'center',
  },
  formRow: {
    flexDirection: 'row',
    gap: 4,
  },
  formDot: {
    width: 16,
    height: 16,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  formChar: {
    color: '#04130C',
    fontSize: 9,
    fontWeight: '900',
  },
  sbCenter: {
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  sbClockPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    marginBottom: 6,
  },
  sbClockLive: {
    backgroundColor: Colors.liveSoft,
  },
  liveDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.live,
  },
  sbClockText: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  sbScore: {
    color: Colors.textPrimary,
    fontSize: 32,
    fontWeight: '900',
    letterSpacing: 1,
  },
  sbRef: {
    color: Colors.textMuted,
    fontSize: 10.5,
    marginTop: 4,
    maxWidth: 125,
  },
  periodStrip: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  periodCell: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  periodLabel: {
    color: Colors.textMuted,
    fontSize: 10,
    fontWeight: '700',
  },
  periodVal: {
    color: Colors.textPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  tabsRow: {
    paddingHorizontal: 14,
    paddingBottom: 10,
    gap: 8,
  },
  tabBtn: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  tabBtnActive: {
    backgroundColor: Colors.accent,
  },
  tabText: {
    color: Colors.textSecondary,
    fontSize: 12.5,
    fontWeight: '700',
  },
  tabTextActive: {
    color: '#04130C',
    fontWeight: '900',
  },
  body: {
    flex: 1,
  },
  bodyContent: {
    padding: 16,
    paddingBottom: 110,
    gap: 12,
  },
  card: {
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.lg,
    padding: 15,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  cardTitle: {
    color: Colors.textPrimary,
    fontSize: 15,
    fontWeight: '800',
    marginBottom: 12,
  },
  mutedCenter: {
    color: Colors.textMuted,
    fontSize: 13,
    textAlign: 'center',
    paddingVertical: 14,
  },
  eventRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 9,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.border,
  },
  eventSide: {
    flex: 1,
  },
  eventPlayer: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  eventDetail: {
    color: Colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  minutePill: {
    marginHorizontal: 10,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: Radius.full,
  },
  minutePillText: {
    color: Colors.accentBright,
    fontSize: 11,
    fontWeight: '800',
  },
  statBlock: {
    marginBottom: 14,
  },
  statTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  statVal: {
    color: Colors.textPrimary,
    fontSize: 13.5,
    fontWeight: '800',
    minWidth: 42,
  },
  statLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  statBarTrack: {
    height: 7,
    borderRadius: 4,
    backgroundColor: Colors.bgElevated,
    flexDirection: 'row',
    overflow: 'hidden',
    gap: 2,
  },
  statBarHome: {
    backgroundColor: Colors.accent,
    height: '100%',
  },
  statBarAway: {
    backgroundColor: Colors.blue,
    height: '100%',
  },
  oddsGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  oddBtn: {
    flex: 1,
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.borderStrong,
  },
  oddBtnSelected: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  oddBtnLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 4,
  },
  oddBtnVal: {
    color: Colors.gold,
    fontSize: 16,
    fontWeight: '900',
  },
  predHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  predReward: {
    color: Colors.gold,
    fontSize: 12,
    fontWeight: '800',
    backgroundColor: Colors.goldSoft,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.full,
  },
  predDone: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.accentSoft,
    padding: 12,
    borderRadius: Radius.md,
  },
  predDoneText: {
    color: Colors.accentBright,
    fontSize: 13,
    fontWeight: '600',
  },
  predSteppers: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    marginVertical: 10,
  },
  stepperCol: {
    alignItems: 'center',
    gap: 6,
  },
  stepperTeam: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '800',
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnText: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  stepVal: {
    color: Colors.textPrimary,
    fontSize: 22,
    fontWeight: '900',
    minWidth: 24,
    textAlign: 'center',
  },
  predDash: {
    color: Colors.textMuted,
    fontSize: 24,
    fontWeight: '900',
    marginTop: 18,
  },
  predSubmitBtn: {
    backgroundColor: Colors.accent,
    borderRadius: Radius.md,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 6,
  },
  predSubmitText: {
    color: '#04130C',
    fontSize: 14,
    fontWeight: '900',
  },
  tagRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  tagChip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
    backgroundColor: Colors.bgElevated,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  tagChipActive: {
    backgroundColor: Colors.blueSoft,
    borderColor: Colors.blue,
  },
  tagChipText: {
    color: Colors.textSecondary,
    fontSize: 11.5,
    fontWeight: '700',
  },
  tagChipTextActive: {
    color: Colors.blue,
  },
  chatInputRow: {
    flexDirection: 'row',
    gap: 8,
  },
  chatInput: {
    flex: 1,
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 12,
    paddingVertical: 9,
    color: Colors.textPrimary,
    fontSize: 13.5,
  },
  chatSendBtn: {
    width: 42,
    borderRadius: Radius.md,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chatBubble: {
    backgroundColor: Colors.bgElevated,
    borderRadius: Radius.md,
    padding: 12,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  chatBubbleTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  chatAuthorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  chatAuthor: {
    color: Colors.textPrimary,
    fontSize: 12.5,
    fontWeight: '800',
  },
  chatBadge: {
    color: Colors.gold,
    fontSize: 10.5,
    fontWeight: '700',
  },
  chatTeamTag: {
    backgroundColor: Colors.bgPill,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  chatTeamTagText: {
    color: Colors.accentBright,
    fontSize: 10,
    fontWeight: '800',
  },
  chatTime: {
    color: Colors.textMuted,
    fontSize: 10.5,
  },
  chatBody: {
    color: Colors.textSecondary,
    fontSize: 13,
    lineHeight: 18,
  },
  likeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  likeCount: {
    color: Colors.textMuted,
    fontSize: 11.5,
    fontWeight: '700',
  },
});
