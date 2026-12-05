export const Colors = {
  bg: '#080C14',
  bgElevated: '#101726',
  bgCard: '#141D2F',
  bgCardPressed: '#1B2740',
  bgInput: '#0D1422',
  bgPill: '#182236',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.14)',

  textPrimary: '#F8FAFC',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',

  live: '#EF4444',
  liveSoft: 'rgba(239, 68, 68, 0.16)',

  accent: '#10B981',
  accentBright: '#34D399',
  accentSoft: 'rgba(16, 185, 129, 0.16)',

  gold: '#F59E0B',
  goldSoft: 'rgba(245, 158, 11, 0.16)',

  blue: '#38BDF8',
  blueSoft: 'rgba(56, 189, 248, 0.16)',

  purple: '#A78BFA',
  purpleSoft: 'rgba(167, 139, 250, 0.16)',

  pitchDark: '#0C4A2B',
  pitchLight: '#0F5C35',
  pitchLine: 'rgba(255, 255, 255, 0.28)',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 999,
} as const;

export const TabularNumStyle = {
  fontVariant: ['tabular-nums' as const],
};
