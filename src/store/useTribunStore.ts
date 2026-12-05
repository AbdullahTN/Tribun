import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { formatDateParam } from '../services/espnApi';
import {
  ApiKeyConfig,
  fetchMatchesUnified,
  getDefaultApiConfig,
} from '../services/sportsProvider';
import {
  ChatMessage,
  CouponPick,
  LiveAlert,
  Match,
  NotificationPrefs,
  PlacedCoupon,
  SportType,
  TeamInfo,
  ThemeMode,
  UserPrediction,
} from '../types/sports';
import { triggerLightHaptic, triggerMediumHaptic, triggerSuccessHaptic } from '../utils/haptics';

export type MainFilterMode = 'all' | 'live' | 'iddaa' | 'favorites';

interface TribunState {
  // Appearance
  themeMode: ThemeMode;

  // Filters
  selectedSport: SportType;
  selectedDateIso: string; // YYYY-MM-DD
  filterMode: MainFilterMode;
  searchQuery: string;

  // Live API Data
  apiConfig: ApiKeyConfig;
  activeSourceLabel: string;
  apiWarning: string | null;
  matches: Match[];
  matchCache: Record<string, Match>;
  isLoadingMatches: boolean;
  isRefreshing: boolean;
  lastUpdatedText: string;
  fetchError: string | null;

  // Favorites & Alerts
  favoriteMatchIds: string[];
  favoriteTeams: TeamInfo[];
  activeAlert: LiveAlert | null;
  notificationPrefs: NotificationPrefs;

  // Sanal Kupon
  couponSlip: CouponPick[];
  placedCoupons: PlacedCoupon[];
  virtualBalance: number;
  isCouponSheetOpen: boolean;

  // Forum & Predictions
  chatMessages: ChatMessage[];
  predictions: Record<string, UserPrediction>;
  userPoints: number;

  // Actions
  toggleTheme: () => void;
  setSelectedSport: (sport: SportType) => void;
  shiftDate: (deltaDays: number) => void;
  setDateIso: (iso: string) => void;
  setFilterMode: (mode: MainFilterMode) => void;
  setSearchQuery: (q: string) => void;

  updateApiConfig: (patch: Partial<ApiKeyConfig>) => void;
  loadMatches: (opts?: { silent?: boolean }) => Promise<void>;

  toggleFavoriteMatch: (match: Match) => void;
  toggleFavoriteTeam: (team: TeamInfo) => void;
  dismissAlert: () => void;
  updateNotificationPrefs: (patch: Partial<NotificationPrefs>) => void;

  toggleCouponPick: (pick: CouponPick) => void;
  removeCouponPick: (matchId: string) => void;
  clearCouponSlip: () => void;
  setCouponSheetOpen: (open: boolean) => void;
  placeCoupon: (stake: number) => { ok: boolean; message: string };

  addChatMessage: (matchId: string, text: string, teamTag?: string) => void;
  toggleChatLike: (messageId: string) => void;
  submitPrediction: (matchId: string, homeScore: number, awayScore: number) => void;
}

function todayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function isoToDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

export const useTribunStore = create<TribunState>()(
  persist(
    (set, get) => ({
      themeMode: 'light', // Classic iconic Maçkolik Navy + Crisp White default

      selectedSport: 'football',
      selectedDateIso: todayIso(),
      filterMode: 'all',
      searchQuery: '',

      apiConfig: getDefaultApiConfig(),
      activeSourceLabel: 'Ücretsiz Canlı Akış (ESPN)',
      apiWarning: null,
      matches: [],
      matchCache: {},
      isLoadingMatches: false,
      isRefreshing: false,
      lastUpdatedText: '',
      fetchError: null,

      favoriteMatchIds: [],
      favoriteTeams: [],
      activeAlert: null,
      notificationPrefs: {
        goals: true,
        cards: true,
        favoritesOnly: false,
        hapticsEnabled: true,
      },

      couponSlip: [],
      placedCoupons: [],
      virtualBalance: 2500,
      isCouponSheetOpen: false,

      chatMessages: [],
      predictions: {},
      userPoints: 1000,

      toggleTheme: () => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set((s) => ({ themeMode: s.themeMode === 'light' ? 'dark' : 'light' }));
      },

      setSelectedSport: (sport) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ selectedSport: sport });
        get().loadMatches();
      },

      shiftDate: (deltaDays) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const dt = isoToDate(get().selectedDateIso);
        dt.setDate(dt.getDate() + deltaDays);
        const y = dt.getFullYear();
        const m = String(dt.getMonth() + 1).padStart(2, '0');
        const d = String(dt.getDate()).padStart(2, '0');
        set({ selectedDateIso: `${y}-${m}-${d}` });
        get().loadMatches();
      },

      setDateIso: (iso) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ selectedDateIso: iso });
        get().loadMatches();
      },

      setFilterMode: (filterMode) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ filterMode });
      },

      setSearchQuery: (searchQuery) => set({ searchQuery }),

      updateApiConfig: (patch) => {
        set((s) => ({
          apiConfig: { ...s.apiConfig, ...patch },
          apiWarning: null,
        }));
      },

      loadMatches: async (opts) => {
        const silent = Boolean(opts?.silent);
        const {
          apiConfig,
          selectedSport,
          selectedDateIso,
          matches: prevMatches,
          favoriteMatchIds,
          favoriteTeams,
          notificationPrefs,
        } = get();

        if (!silent) {
          set({
            isLoadingMatches: prevMatches.length === 0,
            isRefreshing: prevMatches.length > 0,
            fetchError: null,
          });
        }

        try {
          const dt = isoToDate(selectedDateIso);
          const { matches: fresh, activeSourceLabel, warning } = await fetchMatchesUnified(
            selectedSport,
            dt,
            apiConfig
          );

          // Compare scores against previous snapshot for real live goal alerts
          const prevMap = new Map(prevMatches.map((m) => [m.id, m]));
          let detectedAlert: LiveAlert | null = null;

          const annotated = fresh.map((m) => {
            const old = prevMap.get(m.id);
            if (old && m.status === 'LIVE') {
              const homeScored = m.homeScore > old.homeScore;
              const awayScored = m.awayScore > old.awayScore;
              if (homeScored || awayScored) {
                const scoringTeam = homeScored ? m.home.name : m.away.name;
                const isFav =
                  favoriteMatchIds.includes(m.id) ||
                  favoriteTeams.some((t) => t.id === m.home.id || t.id === m.away.id);
                if (notificationPrefs.goals && (!notificationPrefs.favoritesOnly || isFav)) {
                  detectedAlert = {
                    id: `goal-${Date.now()}-${m.id}`,
                    matchId: m.id,
                    title: `GOOOL! ${scoringTeam} (${m.clockDisplay})`,
                    subtitle: `${m.home.name} ${m.homeScore} - ${m.awayScore} ${m.away.name}`,
                    createdAt: Date.now(),
                  };
                }
                return {
                  ...m,
                  goalFlashSide: homeScored ? ('home' as const) : ('away' as const),
                };
              }
            }
            return m;
          });

          if (detectedAlert) {
            triggerMediumHaptic(notificationPrefs.hapticsEnabled);
          }

          const nowStr = new Date().toLocaleTimeString('tr-TR', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          });

          set((s) => {
            const nextCache = { ...s.matchCache };
            annotated.forEach((m) => {
              nextCache[m.id] = m;
            });
            return {
              matches: annotated,
              matchCache: nextCache,
              activeSourceLabel,
              apiWarning: warning ?? null,
              isLoadingMatches: false,
              isRefreshing: false,
              fetchError: null,
              lastUpdatedText: `${nowStr} · ${formatDateParam(dt)}`,
              activeAlert: detectedAlert ?? s.activeAlert,
            };
          });
        } catch (err: any) {
          set({
            isLoadingMatches: false,
            isRefreshing: false,
            fetchError: err?.message || 'Canlı skor sunucusuna bağlanılamadı.',
          });
        }
      },

      toggleFavoriteMatch: (match) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const cur = get().favoriteMatchIds;
        const exists = cur.includes(match.id);
        set((s) => ({
          favoriteMatchIds: exists ? cur.filter((id) => id !== match.id) : [...cur, match.id],
          matchCache: { ...s.matchCache, [match.id]: match },
        }));
      },

      toggleFavoriteTeam: (team) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const cur = get().favoriteTeams;
        const exists = cur.some((t) => t.id === team.id);
        set({
          favoriteTeams: exists ? cur.filter((t) => t.id !== team.id) : [...cur, team],
        });
      },

      dismissAlert: () => set({ activeAlert: null }),

      updateNotificationPrefs: (patch) =>
        set((s) => ({ notificationPrefs: { ...s.notificationPrefs, ...patch } })),

      toggleCouponPick: (pick) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const slip = get().couponSlip;
        const exact = slip.find(
          (p) =>
            p.matchId === pick.matchId &&
            p.marketLabel === pick.marketLabel &&
            p.selection === pick.selection
        );
        if (exact) {
          set({ couponSlip: slip.filter((p) => p.matchId !== pick.matchId) });
          return;
        }
        const filtered = slip.filter((p) => p.matchId !== pick.matchId);
        set({ couponSlip: [...filtered, pick] });
      },

      removeCouponPick: (matchId) =>
        set((s) => ({ couponSlip: s.couponSlip.filter((p) => p.matchId !== matchId) })),

      clearCouponSlip: () => set({ couponSlip: [] }),

      setCouponSheetOpen: (open) => set({ isCouponSheetOpen: open }),

      placeCoupon: (stake) => {
        const { couponSlip, virtualBalance, notificationPrefs } = get();
        if (couponSlip.length === 0) {
          return { ok: false, message: 'Kuponuna en az 1 maç eklemelisin.' };
        }
        if (stake <= 0 || stake > virtualBalance) {
          return { ok: false, message: 'Yetersiz sanal bakiye.' };
        }
        const totalOdd = Number(couponSlip.reduce((acc, p) => acc * p.odd, 1).toFixed(2));
        const potentialReturn = Math.round(stake * totalOdd);
        const newCoupon: PlacedCoupon = {
          id: `KPN-${Math.floor(1000 + Math.random() * 9000)}`,
          createdAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
          picks: [...couponSlip],
          stake,
          totalOdd,
          potentialReturn,
          status: 'PENDING',
        };
        triggerSuccessHaptic(notificationPrefs.hapticsEnabled);
        set((s) => ({
          placedCoupons: [newCoupon, ...s.placedCoupons],
          couponSlip: [],
          virtualBalance: s.virtualBalance - stake,
          isCouponSheetOpen: false,
        }));
        return { ok: true, message: `Kupon onaylandı! Olası kazanç: ${potentialReturn} TP` };
      },

      addChatMessage: (matchId, text, teamTag) => {
        const trimmed = text.trim();
        if (!trimmed) return;
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const msg: ChatMessage = {
          id: `msg-${Date.now()}`,
          matchId,
          author: 'Tribün Üyesi',
          badge: '⭐ Forum',
          teamTag,
          text: trimmed,
          timestamp: 'Az önce',
          likes: 0,
        };
        set((s) => ({ chatMessages: [msg, ...s.chatMessages] }));
      },

      toggleChatLike: (messageId) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set((s) => ({
          chatMessages: s.chatMessages.map((m) =>
            m.id === messageId
              ? {
                  ...m,
                  likedByMe: !m.likedByMe,
                  likes: m.likedByMe ? Math.max(0, m.likes - 1) : m.likes + 1,
                }
              : m
          ),
        }));
      },

      submitPrediction: (matchId, homeScore, awayScore) => {
        triggerSuccessHaptic(get().notificationPrefs.hapticsEnabled);
        const already = Boolean(get().predictions[matchId]);
        set((s) => ({
          predictions: {
            ...s.predictions,
            [matchId]: {
              matchId,
              homeScore,
              awayScore,
              submittedAt: new Date().toLocaleTimeString('tr-TR', {
                hour: '2-digit',
                minute: '2-digit',
              }),
            },
          },
          userPoints: already ? s.userPoints : s.userPoints + 25,
        }));
      },
    }),
    {
      name: 'tribun-mackolik-v2',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({
        themeMode: s.themeMode,
        apiConfig: s.apiConfig,
        favoriteMatchIds: s.favoriteMatchIds,
        favoriteTeams: s.favoriteTeams,
        placedCoupons: s.placedCoupons,
        virtualBalance: s.virtualBalance,
        predictions: s.predictions,
        userPoints: s.userPoints,
        notificationPrefs: s.notificationPrefs,
        chatMessages: s.chatMessages,
      }),
    }
  )
);
