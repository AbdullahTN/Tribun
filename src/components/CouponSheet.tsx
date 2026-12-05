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
import { Colors, Radius, TabularNumStyle } from '../theme/tokens';

const STAKE_PRESETS = [50, 100, 250, 500];

export function CouponSheet() {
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
      {/* Floating iOS Pill above Tab Bar */}
      {couponSlip.length > 0 && !isOpen && (
        <View style={[styles.floatingWrap, { bottom: 68 + insets.bottom }]}>
          <Pressable
            onPress={() => setOpen(true)}
            style={({ pressed }) => [styles.floatingBar, pressed && { opacity: 0.9 }]}
          >
            <View style={styles.countBadge}>
              <Text style={[styles.countText, TabularNumStyle]}>{couponSlip.length}</Text>
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.floatingTitle}>Sanal Kuponum</Text>
              <Text style={styles.floatingSub}>Dokun ve kuponu onayla</Text>
            </View>
            <View style={styles.oddPill}>
              <Text style={styles.oddPillLabel}>ORAN</Text>
              <Text style={[styles.oddPillVal, TabularNumStyle]}>{totalOdd.toFixed(2)}</Text>
            </View>
          </Pressable>
        </View>
      )}

      {/* iOS Slide-up Sheet */}
      <Modal
        visible={isOpen}
        animationType="slide"
        transparent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.backdrop}>
          <Pressable style={styles.backdropDismiss} onPress={() => setOpen(false)} />
          <View style={[styles.sheet, { paddingBottom: Math.max(20, insets.bottom + 12) }]}>
            <View style={styles.handle} />

            <View style={styles.sheetHeader}>
              <View>
                <Text style={styles.sheetTitle}>Sanal Kupon Sepeti</Text>
                <Text style={styles.sheetSub}>
                  Bakiye: <Text style={styles.balanceHighlight}>{virtualBalance} TP</Text> (Eğlence amaçlı)
                </Text>
              </View>
              <View style={styles.headerActions}>
                {couponSlip.length > 0 && (
                  <Pressable onPress={clearSlip} style={styles.clearBtn}>
                    <Text style={styles.clearBtnText}>Temizle</Text>
                  </Pressable>
                )}
                <Pressable onPress={() => setOpen(false)} style={styles.closeBtn}>
                  <Ionicons name="close" size={20} color={Colors.textPrimary} />
                </Pressable>
              </View>
            </View>

            {couponSlip.length === 0 ? (
              <View style={styles.emptyBox}>
                <Ionicons name="receipt-outline" size={38} color={Colors.textMuted} />
                <Text style={styles.emptyTitle}>Kuponun henüz boş</Text>
                <Text style={styles.emptySub}>
                  Bülten veya Maç Detayı ekranından oranlara dokunarak seçim ekleyebilirsin.
                </Text>
              </View>
            ) : (
              <>
                <ScrollView style={styles.pickList} showsVerticalScrollIndicator={false}>
                  {couponSlip.map((pick) => (
                    <View key={pick.matchId} style={styles.pickCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.pickMatch} numberOfLines={1}>
                          {pick.matchLabel}
                        </Text>
                        <Text style={styles.pickMarket}>
                          {pick.marketLabel} · <Text style={styles.pickSel}>{pick.selection}</Text>
                        </Text>
                      </View>
                      <View style={styles.pickRight}>
                        <Text style={[styles.pickOdd, TabularNumStyle]}>
                          {pick.odd.toFixed(2)}
                        </Text>
                        <Pressable onPress={() => removePick(pick.matchId)} hitSlop={8}>
                          <Ionicons name="trash-outline" size={17} color={Colors.textMuted} />
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </ScrollView>

                <View style={styles.stakeSection}>
                  <Text style={styles.stakeLabel}>Tahmin Tutarı (Tribün Puanı)</Text>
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
                          style={[styles.presetBtn, active && styles.presetBtnActive]}
                        >
                          <Text
                            style={[
                              styles.presetText,
                              active && styles.presetTextActive,
                              TabularNumStyle,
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
                      style={[styles.stakeInput, TabularNumStyle]}
                      placeholder="Tutar"
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>

                  {feedback && <Text style={styles.errorText}>{feedback}</Text>}

                  <View style={styles.summaryRow}>
                    <View>
                      <Text style={styles.summaryLabel}>Toplam Oran</Text>
                      <Text style={[styles.summaryVal, TabularNumStyle]}>
                        {totalOdd.toFixed(2)}
                      </Text>
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={styles.summaryLabel}>Olası Kazanç</Text>
                      <Text style={[styles.summaryValGreen, TabularNumStyle]}>
                        {potentialReturn} TP
                      </Text>
                    </View>
                  </View>

                  <Pressable
                    onPress={handleConfirm}
                    style={({ pressed }) => [styles.confirmBtn, pressed && { opacity: 0.85 }]}
                  >
                    <Ionicons name="checkmark-circle" size={20} color="#04130C" />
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
    left: 14,
    right: 14,
    zIndex: 50,
  },
  floatingBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#10241D',
    borderWidth: 1,
    borderColor: Colors.accent,
    borderRadius: Radius.xl,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 8,
  },
  countBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#04130C',
    fontSize: 14,
    fontWeight: '900',
  },
  floatingTitle: {
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
  },
  floatingSub: {
    color: Colors.accentBright,
    fontSize: 11,
    fontWeight: '500',
  },
  oddPill: {
    backgroundColor: 'rgba(16, 185, 129, 0.18)',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 5,
    alignItems: 'center',
  },
  oddPillLabel: {
    color: Colors.textSecondary,
    fontSize: 9,
    fontWeight: '700',
  },
  oddPillVal: {
    color: Colors.accentBright,
    fontSize: 15,
    fontWeight: '800',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'flex-end',
  },
  backdropDismiss: {
    flex: 1,
  },
  sheet: {
    backgroundColor: Colors.bgElevated,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderTopWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 18,
    paddingTop: 10,
    maxHeight: '84%',
  },
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignSelf: 'center',
    marginBottom: 14,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
  },
  sheetTitle: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
  },
  sheetSub: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  balanceHighlight: {
    color: Colors.gold,
    fontWeight: '700',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  clearBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    backgroundColor: Colors.bgPill,
  },
  clearBtnText: {
    color: Colors.live,
    fontSize: 12,
    fontWeight: '700',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.bgPill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 36,
    gap: 8,
  },
  emptyTitle: {
    color: Colors.textPrimary,
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    color: Colors.textSecondary,
    fontSize: 13,
    textAlign: 'center',
    paddingHorizontal: 20,
  },
  pickList: {
    maxHeight: 230,
  },
  pickCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  pickMatch: {
    color: Colors.textPrimary,
    fontSize: 13,
    fontWeight: '700',
  },
  pickMarket: {
    color: Colors.textSecondary,
    fontSize: 12,
    marginTop: 2,
  },
  pickSel: {
    color: Colors.accentBright,
    fontWeight: '700',
  },
  pickRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  pickOdd: {
    color: Colors.gold,
    fontSize: 15,
    fontWeight: '800',
  },
  stakeSection: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: Colors.borderStrong,
    paddingTop: 14,
    marginTop: 6,
  },
  stakeLabel: {
    color: Colors.textSecondary,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  presetsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  presetBtn: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.md,
    backgroundColor: Colors.bgCard,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  presetBtnActive: {
    backgroundColor: Colors.accentSoft,
    borderColor: Colors.accent,
  },
  presetText: {
    color: Colors.textSecondary,
    fontSize: 13,
    fontWeight: '700',
  },
  presetTextActive: {
    color: Colors.accentBright,
  },
  stakeInput: {
    flex: 1,
    backgroundColor: Colors.bgInput,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    paddingHorizontal: 10,
    paddingVertical: 8,
    color: Colors.textPrimary,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'right',
  },
  errorText: {
    color: Colors.live,
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: Colors.bgCard,
    borderRadius: Radius.md,
    padding: 12,
    marginBottom: 12,
  },
  summaryLabel: {
    color: Colors.textSecondary,
    fontSize: 11,
    fontWeight: '600',
  },
  summaryVal: {
    color: Colors.textPrimary,
    fontSize: 18,
    fontWeight: '800',
    marginTop: 2,
  },
  summaryValGreen: {
    color: Colors.accentBright,
    fontSize: 18,
    fontWeight: '900',
    marginTop: 2,
  },
  confirmBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: Colors.accent,
    borderRadius: Radius.lg,
    paddingVertical: 14,
  },
  confirmBtnText: {
    color: '#04130C',
    fontSize: 15,
    fontWeight: '800',
  },
});
