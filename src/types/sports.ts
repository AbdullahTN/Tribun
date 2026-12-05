export type SportType = 'football' | 'basketball' | 'tennis';

export type MatchStatus = 'LIVE' | 'HT' | 'FT' | 'NS' | 'POSTPONED';

export type ThemeMode = 'light' | 'dark';

export interface TeamInfo {
  id: string;
  name: string;
  shortName: string;
  logo?: string;
  primaryColor: string;
  secondaryColor: string;
  form?: string[];
}

export interface MatchEvent {
  id: string;
  minute: string;
  side: 'home' | 'away';
  type: 'goal' | 'penalty' | 'own_goal' | 'yellow' | 'red' | 'sub' | 'info';
  player: string;
  detail?: string;
}

export interface MatchStatItem {
  label: string;
  home: string;
  away: string;
  homeNum: number;
  awayNum: number;
}

export interface LineupPlayer {
  id: string;
  number: string;
  name: string;
  position: string; // e.g. G, LB, CD-L, CD-R, RB, DM, CM, AM-L, AM, AM-R, F
  formationPlace?: number;
  grid?: string; // API-Football exact grid e.g. "2:1", "4:3"
  starter: boolean;
  hasGoal?: boolean;
  hasYellow?: boolean;
  hasRed?: boolean;
  subbedIn?: boolean;
  subbedOut?: boolean;
}

export interface TeamLineup {
  formation: string;
  coach?: string;
  starters: LineupPlayer[];
  bench: LineupPlayer[];
}

export interface MatchOdds {
  provider?: string;
  ms1?: number;
  msX?: number;
  ms2?: number;
  overLine?: string;
  overOdd?: number;
  underOdd?: number;
  spreadDetail?: string;
  isLiveMarket?: boolean;
}

export interface BookmakerOddsRow {
  platform: 'İddaa' | 'Nesine' | 'Misli' | 'Bilyoner';
  color: string;
  ms1: number;
  msX?: number;
  ms2: number;
  over25?: number;
  under25?: number;
}

export interface Match {
  id: string;
  sport: SportType;
  leagueSlug: string;
  leagueName: string;
  leagueCountry: string;
  leagueFlag: string;
  leaguePriority: number;
  kickoffIso: string;
  kickoffTime: string;
  status: MatchStatus;
  clockDisplay: string;
  home: TeamInfo;
  away: TeamInfo;
  homeScore: number;
  awayScore: number;
  halfTimeScore?: string;
  homeRedCards: number;
  awayRedCards: number;
  periodScores?: { label: string; home: string; away: string }[];
  venue?: string;
  odds?: MatchOdds;
  goalFlashSide?: 'home' | 'away' | null;
}

export interface LastFiveGame {
  date: string;
  opponent: string;
  opponentLogo?: string;
  score: string;
  result: 'G' | 'B' | 'M';
  isHome: boolean;
}

export interface HeadToHeadMatch {
  id: string;
  date: string;
  competition: string;
  homeName: string;
  awayName: string;
  homeLogo?: string;
  awayLogo?: string;
  homeScore: number;
  awayScore: number;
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
  gd: string;
  points: number;
  note?: string;
  zone?: 'ucl' | 'uel' | 'conf' | 'playoff' | 'relegation';
  isLivePlaying?: boolean;
}

export interface MatchDetailData {
  matchId: string;
  venue?: string;
  city?: string;
  attendance?: number;
  referee?: string;
  events: MatchEvent[];
  stats: MatchStatItem[];
  homeLineup?: TeamLineup;
  awayLineup?: TeamLineup;
  homeLastFive: LastFiveGame[];
  awayLastFive: LastFiveGame[];
  headToHead: HeadToHeadMatch[];
  odds?: MatchOdds;
  standings: StandingsRow[];
}

export interface LeagueConfig {
  slug: string;
  sport: SportType;
  name: string;
  country: string;
  flag: string;
  priority: number;
}

export interface ChatMessage {
  id: string;
  matchId: string;
  author: string;
  teamTag?: string;
  text: string;
  timestamp: string;
  likes: number;
  likedByMe?: boolean;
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
  createdAt: number;
}

export interface NotificationPrefs {
  goals: boolean;
  cards: boolean;
  favoritesOnly: boolean;
  hapticsEnabled: boolean;
}
