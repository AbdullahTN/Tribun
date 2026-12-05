export type SportType = 'football' | 'basketball' | 'tennis';

export type MatchStatus = 'LIVE' | 'HT' | 'FT' | 'NS';

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  form?: ('G' | 'B' | 'M')[];
}

export interface MatchEvent {
  id: string;
  minute: string;
  side: 'home' | 'away';
  type: 'goal' | 'yellow' | 'red' | 'sub' | 'three_pt' | 'dunk' | 'ace' | 'break';
  player: string;
  assistOrDetail?: string;
}

export interface MatchStatItem {
  label: string;
  home: number;
  away: number;
  suffix?: string;
}

export interface LineupPlayer {
  number: number;
  name: string;
  position: string;
  rating: number;
  row: number; // 0 = GK, 1 = DEF, 2 = MID, 3 = AM, 4 = FWD
  col: number; // 0..1 normalized horizontal position
  hasGoal?: boolean;
  hasYellow?: boolean;
  isCaptain?: boolean;
}

export interface TeamLineup {
  formation: string;
  coach: string;
  starters: LineupPlayer[];
  bench: { number: number; name: string; position: string }[];
}

export interface OddsOption {
  marketKey: string;
  marketLabel: string;
  selection: string;
  odd: number;
}

export interface MatchOdds {
  ms1: number;
  msX?: number; // undefined for tennis / basketball 2-way
  ms2: number;
  over25?: number;
  under25?: number;
  kgVar?: number;
  kgYok?: number;
}

export interface Match {
  id: string;
  sport: SportType;
  leagueId: string;
  leagueName: string;
  leagueCountry: string;
  leagueFlag: string;
  dateOffset: number; // -1 = dün, 0 = bugün, 1 = yarın
  kickoffTime: string;
  status: MatchStatus;
  minute: number; // football min, basketball elapsed min, tennis game count
  clockDisplay: string; // e.g. "67'", "Q3 04:12", "Set 2 · 4-3"
  home: TeamInfo;
  away: TeamInfo;
  homeScore: number;
  awayScore: number;
  periodScores?: { label: string; home: number; away: number }[];
  venue: string;
  referee?: string;
  events: MatchEvent[];
  stats: MatchStatItem[];
  homeLineup?: TeamLineup;
  awayLineup?: TeamLineup;
  odds: MatchOdds;
  lastGoalSide?: 'home' | 'away' | null;
  lastUpdatedAt?: number;
}

export interface StandingsRow {
  rank: number;
  team: TeamInfo;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  gf: number;
  ga: number;
  points: number;
  zone?: 'ucl' | 'uel' | 'playoff' | 'relegation';
}

export interface TopScorer {
  rank: number;
  player: string;
  team: TeamInfo;
  value: number;
  secondaryValue: number; // assists or rebounds
}

export interface LeagueTableData {
  id: string;
  name: string;
  country: string;
  flag: string;
  sport: SportType;
  season: string;
  rows: StandingsRow[];
  topScorers: TopScorer[];
}

export interface ChatMessage {
  id: string;
  matchId: string;
  author: string;
  badge: string;
  teamTag?: string;
  text: string;
  timestamp: string;
  likes: number;
  likedByMe?: boolean;
}

export interface CouponPick {
  matchId: string;
  matchLabel: string;
  sport: SportType;
  marketLabel: string;
  selection: string;
  odd: number;
}

export interface PlacedCoupon {
  id: string;
  createdAt: string;
  picks: CouponPick[];
  stake: number;
  totalOdd: number;
  potentialReturn: number;
  status: 'PENDING' | 'WON' | 'LOST';
}

export interface UserPrediction {
  matchId: string;
  homeScore: number;
  awayScore: number;
  submittedAt: string;
}

export interface LiveAlert {
  id: string;
  matchId: string;
  title: string;
  subtitle: string;
  sport: SportType;
  createdAt: number;
}

export interface ApiConfig {
  provider: 'simulation' | 'api-football' | 'football-data';
  apiKey: string;
  simulationEnabled: boolean;
}

export interface NotificationPrefs {
  goals: boolean;
  cards: boolean;
  kickoff: boolean;
  favoritesOnly: boolean;
  hapticsEnabled: boolean;
}
