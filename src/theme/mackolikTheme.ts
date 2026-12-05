import { ThemeMode } from '../types/sports';

export interface MackolikPalette {
  mode: ThemeMode;
  // Brand Header (Signature Maçkolik Navy)
  headerBg: string;
  headerSurface: string;
  headerText: string;
  headerMuted: string;

  // Main Canvas & Rows
  bg: string;
  surface: string;
  surfaceAlt: string;
  rowPressed: string;
  leagueBandBg: string;
  leagueBandText: string;
  leagueBandSub: string;
  border: string;
  borderStrong: string;

  // Text
  textPrimary: string;
  textSecondary: string;
  textMuted: string;

  // Score Box
  scoreBoxBg: string;
  scoreBoxText: string;
  scoreLiveBg: string;
  scoreLiveText: string;
  scoreFlashBg: string;

  // Accents
  red: string;
  redSoft: string;
  green: string;
  greenSoft: string;
  yellow: string;
  yellowSoft: string;
  blue: string;
  blueSoft: string;
  orange: string;

  // Tab Bar
  tabBarBg: string;
  tabBarBorder: string;
  tabActive: string;
  tabInactive: string;
}

export const LIGHT_THEME: MackolikPalette = {
  mode: 'light',
  headerBg: '#0B2239',
  headerSurface: '#133150',
  headerText: '#FFFFFF',
  headerMuted: '#9AB3CC',

  bg: '#EFF3F7',
  surface: '#FFFFFF',
  surfaceAlt: '#F7F9FC',
  rowPressed: '#EBF2F9',
  leagueBandBg: '#E1EAF2',
  leagueBandText: '#0B2239',
  leagueBandSub: '#4D657E',
  border: '#DCE4EC',
  borderStrong: '#C5D2DF',

  textPrimary: '#111D2C',
  textSecondary: '#475A6E',
  textMuted: '#7B8EA3',

  scoreBoxBg: '#EEF2F6',
  scoreBoxText: '#0B2239',
  scoreLiveBg: '#00A859',
  scoreLiveText: '#FFFFFF',
  scoreFlashBg: '#00C46A',

  red: '#D9232E',
  redSoft: 'rgba(217, 35, 46, 0.12)',
  green: '#00A859',
  greenSoft: 'rgba(0, 168, 89, 0.12)',
  yellow: '#F5A600',
  yellowSoft: 'rgba(245, 166, 0, 0.16)',
  blue: '#0072CE',
  blueSoft: 'rgba(0, 114, 206, 0.12)',
  orange: '#F97316',

  tabBarBg: '#FFFFFF',
  tabBarBorder: '#D5DFE9',
  tabActive: '#0B2239',
  tabInactive: '#7B8EA3',
};

export const DARK_THEME: MackolikPalette = {
  mode: 'dark',
  headerBg: '#081728',
  headerSurface: '#10263F',
  headerText: '#FFFFFF',
  headerMuted: '#89A4C0',

  bg: '#0C141F',
  surface: '#131E2D',
  surfaceAlt: '#182638',
  rowPressed: '#1D2E44',
  leagueBandBg: '#19293D',
  leagueBandText: '#F1F5F9',
  leagueBandSub: '#8EA5BD',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.15)',

  textPrimary: '#F3F7FB',
  textSecondary: '#9FB3C8',
  textMuted: '#687E95',

  scoreBoxBg: '#1D2C3F',
  scoreBoxText: '#FFFFFF',
  scoreLiveBg: '#00A859',
  scoreLiveText: '#FFFFFF',
  scoreFlashBg: '#00D472',

  red: '#F03E47',
  redSoft: 'rgba(240, 62, 71, 0.16)',
  green: '#00C268',
  greenSoft: 'rgba(0, 194, 104, 0.16)',
  yellow: '#FFB800',
  yellowSoft: 'rgba(255, 184, 0, 0.18)',
  blue: '#38A3F1',
  blueSoft: 'rgba(56, 163, 241, 0.16)',
  orange: '#FB923C',

  tabBarBg: '#0E1926',
  tabBarBorder: 'rgba(255, 255, 255, 0.10)',
  tabActive: '#00C268',
  tabInactive: '#6D8299',
};

export function getTheme(mode: ThemeMode): MackolikPalette {
  return mode === 'dark' ? DARK_THEME : LIGHT_THEME;
}

export const TabularNum = {
  fontVariant: ['tabular-nums' as const],
};
