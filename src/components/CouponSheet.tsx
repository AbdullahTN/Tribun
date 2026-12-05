import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTribunStore } from '../store/useTribunStore';
import { getTheme, TabularNum } from '../theme/mackolikTheme';

const STAKE_PRESETS = [50, 100, 250, 500];

export function CouponSheet() {
  const themeMode = useTribunStore((s) => s.themeMode);
  const theme = getTheme(themeMode);

  const couponSlip = useTribunStore((s) => s.couponSlip);
  const virtualBalance = useTribunStore((s) => s.virtualBalance);
  const isOpen = useTribunStore((s) => s.isCouponSheetOpen);
  const setOpen = useTribunStore((s) => s.setCouponSheetOpen);
  const removePick = useTribunStore((s) => s.removeCouponPick);
  const clearSlip = useTribunStore((s) => s.clearCouponSlip);
  const placeCoupon = useTribunStore((s) => s.placeCoupon);

  const [stakeText, setStakeText] = useState('100');
  const [feedback, setFeedback] = useState<string | null>(null);
  const insets = useSafeAreaInsets();

  const totalOdd = Number(couponSlip.reduce((acc, p) => acc * p.odd, 1).toFixed(2));
  const stake = Math.max(0, parseInt(stakeText || '0', 10) || 0);
  const potentialReturn = Math.round(stake * totalOdd);

  const handleConfirm = () => {
    const res = placeCoupon(stake);
    if (!res.ok) {
      setFeedback(res.message);
      return;
    }
    setFeedback(null);
    Alert.alert('Kupon Onaylandı', res.message);
  };

  return (
    <>
      {couponSlip.length > 0 && !isOpen && (
        <View style={[styles.floatingWrap, { bottom: 64 + insets.bottom }]}>
          <Pressable
            onPress={() => setOpen(true)}
            style={({ pressed }) => [
              styles.floatingBar,
              { backgroundColor: theme.headerBg, borderColor: theme.green },
              pressed && { opacity: 0.9 },
            ]}
          >
            <View style={[styles.countBadge, { backgroundColor: theme.green }]}>
              <Text style={[styles.countText, TabularNum]}>{couponSlip.length}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.floatingTitle}>İddaa Kuponum</Text>
              <Text style={styles.floatingSub}>Kuponu görmek ve onaylamak için dokun</Text>
            </View>
            <View style={styles.oddPill}>
              <Text style={styles.oddPillLabel}>ORAN</Text>
              <Text style={[styles.oddPillVal, TabularNum]}>{totalOdd.toFixed(2)}</Text>
            </View>
          </Pressable>
        </View>
      )}

      <Modal visible={isOpen} animationType="slide" transparent onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          <Pressable style={{ flex: 1 }} onPress={() => setOpen(false)} />
          <View
            style={[
              styles.sheet,
              {
                backgroundColor: theme.surface,
                borderTopColor: theme.borderStrong,
                paddingBottom: Math.max(20, insets.bottom + 12),
              },
            ]}
          >
            <View style={[styles.handle, { backgroundColor: theme.borderStrong }]} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={[styles.sheetTitle, { color: theme.textPrimary }]}>
                  Sanal İddaa Kuponu
                </Text>
                <Text style={[styles.sheetSub, { color: theme.textSecondary }]}>
                  Bakiye: <Text style={{ color: theme.green, fontWeight: '800' }}>{virtualBalance} TP</Text>
                </Text>
              </View>
              <View style={styles.headerActions}>
                {couponSlip.length > 0 && (
                  <Pressable onPress={clearSlip} style={[styles.clearBtn, { backgroundColor: theme.redSoft }]}>
                    <Text style={[styles.clearBtnText, { color: theme.red }]}>Temizle</Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() => setOpen(false)}
                  style={[styles.closeBtn, { backgroundColor: theme.surfaceAlt }]}
                >
                  <Ionicons name="close" size={20} color={theme.textPrimary} />
                </Pressable>
              </View>
            </View>

            {couponSlip.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="receipt-outline" size={36} color={theme.textMuted} />
                <Text style={[styles.emptyTitle, { color: theme.textPrimary }]}>
                  Kuponun henüz boş
                </Text>
                <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                  İddaa filtresini açıp maçların altındaki oranlara dokunarak seçim ekleyebilirsin.
                </Text>
              </View>
            ) : (
              <>
                <ScrollView style={{ maxHeight: 220 }} showsVerticalScrollIndicator={false}>
                  {couponSlip.map((pick) => (
                    <View
                      key={pick.matchId}
                      style={[
                        styles.pickCard,
                        { backgroundColor: theme.surfaceAlt, borderColor: theme.border },
                      ]}
                    >
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.pickMatch, { color: theme.textPrimary }]} numberOfLines={1}>
                          {pick.matchLabel}
                        </Text>
                        <Text style={[styles.pickMarket, { color: theme.textSecondary }]}>
                          {pick.marketLabel} ·{' '}
                          <Text style={{ color: theme.green, fontWeight: '800' }}>{pick.selection}</Text>
                        </Text>
                      </View>
                      <View style={styles.pickRight}>
                        <Text style={[styles.pickOdd, { color: theme.textPrimary }, TabularNum]}>
                          {pick.odd.toFixed(2)}
                        </Text>
                        <Pressable onPress={() => removePick(pick.matchId)} hitSlop={8}>
                          <Ionicons name="trash-outline" size={17} color={theme.textMuted} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </ScrollView>

                <View style={[styles.stakeSection, { borderTopColor: theme.border }]}>
                  <Text style={[styles.stakeLabel, { color: theme.textSecondary }]}>
                    Misli / Tutar (TP)
                  </Text>
                  <View style={styles.presetsRow}>
                    {STAKE_PRESETS.map((preset) => {
                      const active = stake === preset;
                      return (
                        <Pressable
                          key={preset}
                          onPress={() => {
                            setStakeText(String(preset));
                            setFeedback(null);
                          }}
                          style={[
                            styles.presetBtn,
                            {
                              backgroundColor: active ? theme.green : theme.surfaceAlt,
                              borderColor: active ? theme.green : theme.borderStrong,
                            },
                          ]}
                        >
                          <Text
                            style={[
                              styles.presetText,
                              { color: active ? '#FFFFFF' : theme.textPrimary },
                              TabularNum,
                            ]}
                          >
                            {preset}
                          </Text>
                        </Pressable>
                      );
                    })}
                    <TextInput
                      value={stakeText}
                      onChangeText={(t) => {
                        setStakeText(t.replace(/[^0-9]/g, ''));
                        setFeedback(null);
                      }}
                      keyboardType="number-pad"
                      style={[
                        styles.stakeInput,
                        {
                          backgroundColor: theme.surfaceAlt,
                          borderColor: theme.borderStrong,
                          color: theme.textPrimary,
                        },
                        TabularNum,
                      ]}
                      placeholder="Tutar"
                      placeholderTextColor={theme.textMuted}
                    />
                  </View>

                  {feedback && <Text style={[styles.errorText, { color: theme.red }]}>{feedback}</Text>}

                  <View style={[styles.summaryRow, { backgroundColor: theme.surfaceAlt }]}>
                    <View>
                      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                        Toplam Oran
                      </Text>
                      <Text style={[styles.summaryVal, { color: theme.textPrimary }, TabularNum]}>
                        {totalOdd.toFixed(2)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                        Olası Kazanç
                      </Text>
                      <Text style={[styles.summaryVal, { color: theme.green }, TabularNum]}>
                        {potentialReturn} TP
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={handleConfirm}
                    style={[styles.confirmBtn, { backgroundColor: theme.green }]}
                  >
                    <Ionicons name="checkmark-circle" size={19} color="#FFFFFF" />
                    <Text style={styles.confirmBtnText}>Sanal Kuponu Onayla</Text>
                  </Pressable>
                </View>
              </>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  floatingWrap: {
    position: 'absolute',
    left: 12,
    right: 12,
    zIndex: 50,
  },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 9,
    shadowColor: '#000',
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 8,
  },
  countBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '900',
  },
  floatingTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '800',
  },
  floatingSub: {
    color: '#9AB3CC',
    fontSize: 11,
  },
  oddPill: {
    backgroundColor: 'rgba(0, 168, 89, 0.22)',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignItems: 'center',
  },
  oddPillLabel: {
    color: '#A7F3D0',
    fontSize: 9,
    fontWeight: '800',
  },
  oddPillVal: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 1,
    paddingHorizontal: 16,
    paddingTop: 10,
    maxHeight: '84%',
  },
  handle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTitle: {
    fontSize: 17,
    fontWeight: '900',
  },
  sheetSub: {
    fontSize: 12,
    marginTop: 2,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 6,
  },
  clearBtnText: {
    fontSize: 12,
    fontWeight: '800',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 32,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  emptySub: {
    fontSize: 12.5,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  pickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 8,
    padding: 10,
    marginBottom: 7,
    borderWidth: 1,
  },
  pickMatch: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  pickMarket: {
    fontSize: 11.5,
    marginTop: 2,
  },
  pickRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pickOdd: {
    fontSize: 14,
    fontWeight: '900',
  },
  stakeSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 12,
    marginTop: 6,
  },
  stakeLabel: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 10,
  },
  presetBtn: {
    paddingHorizontal: 11,
    paddingVertical: 8,
    borderRadius: 7,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
  stakeInput: {
    flex: 1,
    borderRadius: 7,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13.5,
    fontWeight: '800',
    textAlign: 'right',
  },
  errorText: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 8,
    padding: 11,
    marginBottom: 12,
  },
  summaryLabel: {
    fontSize: 11,
    fontWeight: '700',
  },
  summaryVal: {
    fontSize: 17,
    fontWeight: '900',
    marginTop: 2,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    borderRadius: 10,
    paddingVertical: 13,
  },
  confirmBtnText: {
    color: '#FFFFFF',
    fontSize: 14.5,
    fontWeight: '900',
  },
});
