import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { INITIAL_CHAT_MESSAGES, INITIAL_MATCHES } from '../data/seedData';
import { fetchHybridMatches } from '../services/sportsApi';
import {
  ApiConfig,
  ChatMessage,
  CouponPick,
  LiveAlert,
  Match,
  MatchStatus,
  NotificationPrefs,
  PlacedCoupon,
  SportType,
  UserPrediction,
} from '../types/sports';
import { triggerLightHaptic, triggerMediumHaptic, triggerSuccessHaptic } from '../utils/haptics';

interface TribunState {
  // Navigation / Filters
  selectedSport: SportType;
  selectedDateOffset: number; // -1, 0, 1
  onlyLive: boolean;
  searchQuery: string;

  // Data
  matches: Match[];
  chatMessages: ChatMessage[];
  dataSourceStatus: string;
  isSyncingApi: boolean;

  // Favorites & Alerts
  favoriteMatchIds: string[];
  favoriteTeamIds: string[];
  activeAlert: LiveAlert | null;
  notificationPrefs: NotificationPrefs;

  // Coupon & Virtual Balance
  couponSlip: CouponPick[];
  placedCoupons: PlacedCoupon[];
  virtualBalance: number;
  isCouponSheetOpen: boolean;

  // Predictions & Profile
  predictions: Record<string, UserPrediction>;
  userPoints: number;

  // Hybrid API Config
  apiConfig: ApiConfig;

  // Actions
  setSelectedSport: (sport: SportType) => void;
  setSelectedDateOffset: (offset: number) => void;
  setOnlyLive: (onlyLive: boolean) => void;
  setSearchQuery: (q: string) => void;

  toggleFavoriteMatch: (matchId: string) => void;
  toggleFavoriteTeam: (teamId: string) => void;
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

  updateApiConfig: (patch: Partial<ApiConfig>) => void;
  syncFromApi: () => Promise<void>;
  tickLiveSimulation: () => void;
  triggerDemoGoal: (matchId?: string) => void;
}

const SIM_SCORERS: Record<string, string[]> = {
  gs: ['V. Osimhen', 'B. Alper Yılmaz', 'Y. Akgün', 'G. Sara', 'D. Mertens'],
  fb: ['Y. En-Nesyri', 'D. Tadić', 'S. Szymański', 'A. Saint-Maximin', 'E. Džeko'],
  bjk: ['Rafa Silva', 'C. Immobile', 'Semih Kılıçsoy', 'Gedson Fernandes'],
  ts: ['S. Banza', 'E. Višća', 'M. Cham', 'A. Nwakaeme'],
  rm: ['K. Mbappé', 'Vinícius Jr.', 'J. Bellingham', 'Rodrygo', 'Arda Güler'],
  bay: ['H. Kane', 'J. Musiala', 'M. Olise', 'L. Sané'],
  ars: ['B. Saka', 'K. Havertz', 'M. Ødegaard', 'G. Martinelli'],
  liv: ['M. Salah', 'L. Díaz', 'D. Núñez', 'C. Gakpo'],
  fbb: ['N. Hayes-Davis', 'T. Biberović', 'M. Gudurić', 'W. Baldwin'],
  efe: ['S. Larkin', 'D. Thompson', 'E. Bryant', 'V. Poirier'],
  lal: ['L. James', 'A. Davis', 'A. Reaves'],
  bos: ['J. Tatum', 'J. Brown', 'D. White'],
};

function randomItem<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const useTribunStore = create<TribunState>()(
  persist(
    (set, get) => ({
      selectedSport: 'football',
      selectedDateOffset: 0,
      onlyLive: false,
      searchQuery: '',

      matches: INITIAL_MATCHES,
      chatMessages: INITIAL_CHAT_MESSAGES,
      dataSourceStatus: 'Canlı Simülasyon Motoru aktif',
      isSyncingApi: false,

      favoriteMatchIds: ['sl-gs-fb', 'ucl-rm-bay', 'el-fb-efe'],
      favoriteTeamIds: ['gs', 'fb', 'fbb'],
      activeAlert: null,
      notificationPrefs: {
        goals: true,
        cards: true,
        kickoff: true,
        favoritesOnly: false,
        hapticsEnabled: true,
      },

      couponSlip: [],
      placedCoupons: [
        {
          id: 'KPN-8492',
          createdAt: 'Bugün · 19:15',
          picks: [
            {
              matchId: 'sl-gs-fb',
              matchLabel: 'Galatasaray - Fenerbahçe',
              sport: 'football',
              marketLabel: '2.5 Üst',
              selection: 'ÜST',
              odd: 1.65,
            },
            {
              matchId: 'epl-mci-che',
              matchLabel: 'Man City - Chelsea',
              sport: 'football',
              marketLabel: 'MS 1',
              selection: '1',
              odd: 1.55,
            },
          ],
          stake: 200,
          totalOdd: 2.56,
          potentialReturn: 512,
          status: 'WON',
        },
      ],
      virtualBalance: 2500,
      isCouponSheetOpen: false,

      predictions: {
        'sl-gs-fb': { matchId: 'sl-gs-fb', homeScore: 2, awayScore: 1, submittedAt: '19:45' },
      },
      userPoints: 1180,

      apiConfig: {
        provider: 'simulation',
        apiKey: '',
        simulationEnabled: true,
      },

      setSelectedSport: (sport) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ selectedSport: sport });
      },
      setSelectedDateOffset: (offset) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ selectedDateOffset: offset });
      },
      setOnlyLive: (onlyLive) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        set({ onlyLive });
      },
      setSearchQuery: (searchQuery) => set({ searchQuery }),

      toggleFavoriteMatch: (matchId) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const cur = get().favoriteMatchIds;
        const exists = cur.includes(matchId);
        set({
          favoriteMatchIds: exists ? cur.filter((id) => id !== matchId) : [...cur, matchId],
        });
      },

      toggleFavoriteTeam: (teamId) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const cur = get().favoriteTeamIds;
        const exists = cur.includes(teamId);
        set({
          favoriteTeamIds: exists ? cur.filter((id) => id !== teamId) : [...cur, teamId],
        });
      },

      dismissAlert: () => set({ activeAlert: null }),

      updateNotificationPrefs: (patch) =>
        set((s) => ({ notificationPrefs: { ...s.notificationPrefs, ...patch } })),

      toggleCouponPick: (pick) => {
        triggerLightHaptic(get().notificationPrefs.hapticsEnabled);
        const slip = get().couponSlip;
        const sameExact = slip.find(
          (p) => p.matchId === pick.matchId && p.marketLabel === pick.marketLabel && p.selection === pick.selection
        );
        if (sameExact) {
          set({ couponSlip: slip.filter((p) => p.matchId !== pick.matchId) });
          return;
        }
        // Replace existing pick from same match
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
        const totalOdd = Number(
          couponSlip.reduce((acc, p) => acc * p.odd, 1).toFixed(2)
        );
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
          author: 'Sen',
          badge: '⭐ Tribün',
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
              submittedAt: new Date().toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' }),
            },
          },
          userPoints: already ? s.userPoints : s.userPoints + 25,
        }));
      },

      updateApiConfig: (patch) =>
        set((s) => ({ apiConfig: { ...s.apiConfig, ...patch } })),

      syncFromApi: async () => {
        const { apiConfig } = get();
        set({ isSyncingApi: true });
        const result = await fetchHybridMatches(apiConfig);
        set((s) => {
          if (result.matches && result.matches.length > 0) {
            // Keep basketball & tennis simulated matches alongside real football API matches
            const nonFootball = s.matches.filter((m) => m.sport !== 'football');
            return {
              matches: [...result.matches, ...nonFootball],
              dataSourceStatus: result.message,
              isSyncingApi: false,
            };
          }
          return {
            dataSourceStatus: result.message,
            isSyncingApi: false,
          };
        });
      },

      tickLiveSimulation: () => {
        const { apiConfig, matches, favoriteMatchIds, favoriteTeamIds, notificationPrefs } = get();
        if (!apiConfig.simulationEnabled) return;

        let newAlert: LiveAlert | null = null;
        const now = Date.now();

        const updated = matches.map((m) => {
          if (m.status !== 'LIVE') return m;

          const clearFlash = m.lastUpdatedAt && now - m.lastUpdatedAt > 4500 ? null : m.lastGoalSide;

          if (m.sport === 'football') {
            const nextMin = m.minute >= 90 ? 90 : m.minute + 1;
            const status: MatchStatus = nextMin >= 90 && Math.random() < 0.25 ? 'FT' : 'LIVE';
            const clockDisplay = status === 'FT' ? 'MS' : `${nextMin}'`;

            // ~7% chance of a goal each tick across live football matches
            if (status === 'LIVE' && Math.random() < 0.065) {
              const side: 'home' | 'away' = Math.random() < 0.54 ? 'home' : 'away';
              const team = side === 'home' ? m.home : m.away;
              const scorers = SIM_SCORERS[team.id] ?? ['Forvet Oyuncusu'];
              const player = randomItem(scorers);
              const nextHome = side === 'home' ? m.homeScore + 1 : m.homeScore;
              const nextAway = side === 'away' ? m.awayScore + 1 : m.awayScore;

              const isFav =
                favoriteMatchIds.includes(m.id) ||
                favoriteTeamIds.includes(m.home.id) ||
                favoriteTeamIds.includes(m.away.id);

              if (notificationPrefs.goals && (!notificationPrefs.favoritesOnly || isFav)) {
                newAlert = {
                  id: `alert-${now}-${m.id}`,
                  matchId: m.id,
                  title: `GOOOL! ${team.name} (${nextMin}')`,
                  subtitle: `${m.home.shortName} ${nextHome} - ${nextAway} ${m.away.shortName} · ${player}`,
                  sport: 'football',
                  createdAt: now,
                };
              }

              return {
                ...m,
                minute: nextMin,
                clockDisplay,
                homeScore: nextHome,
                awayScore: nextAway,
                lastGoalSide: side,
                lastUpdatedAt: now,
                events: [
                  ...m.events,
                  {
                    id: `ev-${now}`,
                    minute: `${nextMin}'`,
                    side,
                    type: 'goal' as const,
                    player,
                    assistOrDetail: 'Canlı Gol',
                  },
                ],
              };
            }

            return {
              ...m,
              minute: nextMin,
              status,
              clockDisplay,
              lastGoalSide: clearFlash,
            };
          }

          if (m.sport === 'basketball') {
            // Basketball scores tick frequently (+2 or +3 points)
            if (Math.random() < 0.45) {
              const side: 'home' | 'away' = Math.random() < 0.52 ? 'home' : 'away';
              const pts = Math.random() < 0.35 ? 3 : 2;
              const team = side === 'home' ? m.home : m.away;
              const nextHome = side === 'home' ? m.homeScore + pts : m.homeScore;
              const nextAway = side === 'away' ? m.awayScore + pts : m.awayScore;
              const scorers = SIM_SCORERS[team.id] ?? ['Skorer'];
              const player = randomItem(scorers);

              const nextPeriods = m.periodScores?.map((p, idx, arr) =>
                idx === arr.length - 1
                  ? {
                      ...p,
                      home: side === 'home' ? p.home + pts : p.home,
                      away: side === 'away' ? p.away + pts : p.away,
                    }
                  : p
              );

              return {
                ...m,
                homeScore: nextHome,
                awayScore: nextAway,
                periodScores: nextPeriods,
                lastGoalSide: side,
                lastUpdatedAt: now,
                events:
                  pts === 3
                    ? [
                        ...m.events,
                        {
                          id: `ev-${now}`,
                          minute: m.clockDisplay,
                          side,
                          type: 'three_pt' as const,
                          player,
                          assistOrDetail: '3 Sayılık İsabet',
                        },
                      ]
                    : m.events,
              };
            }
            return { ...m, lastGoalSide: clearFlash };
          }

          // Tennis
          if (m.sport === 'tennis' && Math.random() < 0.22) {
            const side: 'home' | 'away' = Math.random() < 0.5 ? 'home' : 'away';
            const periods = m.periodScores ? [...m.periodScores] : [];
            if (periods.length > 0) {
              const last = { ...periods[periods.length - 1] };
              if (side === 'home' && last.home < 6) last.home += 1;
              else if (side === 'away' && last.away < 6) last.away += 1;
              periods[periods.length - 1] = last;
              return {
                ...m,
                periodScores: periods,
                clockDisplay: `Set ${periods.length} · ${last.home}-${last.away}`,
                lastGoalSide: side,
                lastUpdatedAt: now,
              };
            }
          }

          return { ...m, lastGoalSide: clearFlash };
        });

        if (newAlert) {
          triggerMediumHaptic(notificationPrefs.hapticsEnabled);
        }

        set((s) => ({
          matches: updated,
          activeAlert: newAlert ?? s.activeAlert,
        }));
      },

      triggerDemoGoal: (matchId = 'sl-gs-fb') => {
        const now = Date.now();
        const { matches, notificationPrefs } = get();
        const target = matches.find((m) => m.id === matchId) ?? matches[0];
        if (!target) return;

        const side: 'home' | 'away' = Math.random() < 0.5 ? 'home' : 'away';
        const team = side === 'home' ? target.home : target.away;
        const player = randomItem(SIM_SCORERS[team.id] ?? ['Yıldız Golcü']);
        const nextHome = side === 'home' ? target.homeScore + 1 : target.homeScore;
        const nextAway = side === 'away' ? target.awayScore + 1 : target.awayScore;
        const nextMin = Math.min(90, target.minute + 1);

        triggerMediumHaptic(notificationPrefs.hapticsEnabled);

        set((s) => ({
          matches: s.matches.map((m) =>
            m.id === target.id
              ? {
                  ...m,
                  minute: nextMin,
                  clockDisplay: m.sport === 'football' ? `${nextMin}'` : m.clockDisplay,
                  homeScore: nextHome,
                  awayScore: nextAway,
                  lastGoalSide: side,
                  lastUpdatedAt: now,
                  events: [
                    ...m.events,
                    {
                      id: `demo-${now}`,
                      minute: m.sport === 'football' ? `${nextMin}'` : m.clockDisplay,
                      side,
                      type: 'goal',
                      player,
                      assistOrDetail: 'Tribün Canlı Bildirim',
                    },
                  ],
                }
              : m
          ),
          activeAlert: {
            id: `demo-alert-${now}`,
            matchId: target.id,
            title: `GOOOL! ${team.name} (${nextMin}')`,
            subtitle: `${target.home.shortName} ${nextHome} - ${nextAway} ${target.away.shortName} · ${player}`,
            sport: target.sport,
            createdAt: now,
          },
        }));
      },
    }),
    {
      name: 'tribun-storage-v1',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (state) => ({
        favoriteMatchIds: state.favoriteMatchIds,
        favoriteTeamIds: state.favoriteTeamIds,
        placedCoupons: state.placedCoupons,
        virtualBalance: state.virtualBalance,
        predictions: state.predictions,
        userPoints: state.userPoints,
        apiConfig: state.apiConfig,
        notificationPrefs: state.notificationPrefs,
      }),
    }
  )
);
