import {
  LineupPlayer,
  Match,
  MatchDetailData,
  MatchEvent,
  MatchOdds,
  MatchStatItem,
  MatchStatus,
  SportType,
  StandingsRow,
  TeamLineup,
} from '../types/sports';
import {
  fetchLeagueStandings as fetchEspnStandings,
  fetchMatchDetail as fetchEspnMatchDetail,
  fetchScoreboardForDate as fetchEspnScoreboard,
} from './espnApi';

export type ApiProviderId = 'espn' | 'api-football' | 'football-data';

export interface ApiKeyConfig {
  provider: ApiProviderId;
  apiFootballKey: string;
  apiFootballMode: 'direct' | 'rapidapi';
  footballDataKey: string;
  autoFallbackToFree: boolean;
}

export interface ApiTestResult {
  ok: boolean;
  message: string;
  quotaInfo?: string;
}

export function getDefaultApiConfig(): ApiKeyConfig {
  const envAf = process.env.EXPO_PUBLIC_API_FOOTBALL_KEY || '';
  const envFd = process.env.EXPO_PUBLIC_FOOTBALL_DATA_KEY || '';
  return {
    provider: envAf ? 'api-football' : envFd ? 'football-data' : 'espn',
    apiFootballKey: envAf,
    apiFootballMode: 'direct',
    footballDataKey: envFd,
    autoFallbackToFree: true,
  };
}

function formatIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatIstanbulTime(iso?: string): string {
  if (!iso) return '--:--';
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

function makeShortName(name: string): string {
  const clean = name.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) return (parts[0][0] + parts[1].slice(0, 2)).toUpperCase();
  return clean.slice(0, 3).toUpperCase() || 'TKM';
}

function getApiFootballHeaders(config: ApiKeyConfig): Record<string, string> {
  const key = config.apiFootballKey.trim();
  if (config.apiFootballMode === 'rapidapi') {
    return {
      'x-rapidapi-key': key,
      'x-rapidapi-host': 'api-football-v1.p.rapidapi.com',
    };
  }
  return {
    'x-apisports-key': key,
  };
}

function getApiFootballBase(config: ApiKeyConfig): string {
  return config.apiFootballMode === 'rapidapi'
    ? 'https://api-football-v1.p.rapidapi.com/v3'
    : 'https://v3.football.api-sports.io';
}

// Priority ordering matching Maçkolik Turkey (Süper Lig, TFF 1. Lig, Türkiye Kupası, UCL, UEL, Top 5)
const API_FOOTBALL_PRIORITY: Record<number, { priority: number; flag: string; nameTr?: string }> = {
  203: { priority: 1, flag: '🇹🇷', nameTr: 'Trendyol Süper Lig' },
  204: { priority: 2, flag: '🇹🇷', nameTr: 'Trendyol 1. Lig' },
  206: { priority: 3, flag: '🇹🇷', nameTr: 'Ziraat Türkiye Kupası' },
  2: { priority: 4, flag: '🇪🇺', nameTr: 'UEFA Şampiyonlar Ligi' },
  3: { priority: 5, flag: '🇪🇺', nameTr: 'UEFA Avrupa Ligi' },
  848: { priority: 6, flag: '🇪🇺', nameTr: 'UEFA Konferans Ligi' },
  39: { priority: 7, flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', nameTr: 'Premier League' },
  140: { priority: 8, flag: '🇪🇸', nameTr: 'La Liga' },
  135: { priority: 9, flag: '🇮🇹', nameTr: 'Serie A' },
  78: { priority: 10, flag: '🇩🇪', nameTr: 'Bundesliga' },
  61: { priority: 11, flag: '🇫🇷', nameTr: 'Ligue 1' },
  88: { priority: 12, flag: '🇳🇱', nameTr: 'Eredivisie' },
  94: { priority: 13, flag: '🇵🇹', nameTr: 'Liga Portugal' },
};

function mapApiFootballStatus(short: string, elapsed: number | null, kickoffTime: string): {
  status: MatchStatus;
  clockDisplay: string;
} {
  if (['1H', '2H', 'ET', 'P', 'BT', 'LIVE'].includes(short)) {
    return { status: 'LIVE', clockDisplay: elapsed ? `${elapsed}'` : 'CANLI' };
  }
  if (short === 'HT') return { status: 'HT', clockDisplay: 'İY' };
  if (['FT', 'AET', 'PEN'].includes(short)) return { status: 'FT', clockDisplay: 'MS' };
  if (['PST', 'CANC', 'ABD', 'SUSP', 'INT'].includes(short)) {
    return { status: 'POSTPONED', clockDisplay: 'ERT' };
  }
  return { status: 'NS', clockDisplay: kickoffTime };
}

export async function testApiConnection(config: ApiKeyConfig): Promise<ApiTestResult> {
  if (config.provider === 'espn') {
    try {
      const res = await fetch('https://site.api.espn.com/apis/site/v2/sports/soccer/tur.1/scoreboard');
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return { ok: true, message: 'Ücretsiz Canlı Akış (ESPN) aktif ve hızlı çalışıyor.' };
    } catch (e: any) {
      return { ok: false, message: `Bağlantı hatası: ${e?.message}` };
    }
  }

  if (config.provider === 'api-football') {
    if (!config.apiFootballKey.trim()) {
      return { ok: false, message: 'Önce API-Football anahtarını gir.' };
    }
    try {
      const res = await fetch(`${getApiFootballBase(config)}/status`, {
        headers: getApiFootballHeaders(config),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (json?.errors && Object.keys(json.errors).length > 0) {
        const errMsg = Object.values(json.errors).join(' · ');
        return { ok: false, message: `API Hatası: ${errMsg}` };
      }
      const req = json?.response?.requests;
      const sub = json?.response?.subscription;
      const used = req?.current ?? 0;
      const limit = req?.limit_day ?? 100;
      return {
        ok: true,
        message: `API-Football bağlandı! Plan: ${sub?.plan || 'Aktif'}`,
        quotaInfo: `Günlük kota: ${used} / ${limit} kullanıldı (${Math.max(0, limit - used)} kaldı)`,
      };
    } catch (e: any) {
      return { ok: false, message: `Bağlantı başarısız: ${e?.message}` };
    }
  }

  if (config.provider === 'football-data') {
    if (!config.footballDataKey.trim()) {
      return { ok: false, message: 'Önce football-data.org X-Auth-Token anahtarını gir.' };
    }
    try {
      const res = await fetch('https://api.football-data.org/v4/competitions', {
        headers: { 'X-Auth-Token': config.footballDataKey.trim() },
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        throw new Error(`HTTP ${res.status} ${text.slice(0, 60)}`);
      }
      const json = await res.json();
      const count = json?.count ?? json?.competitions?.length ?? 0;
      return {
        ok: true,
        message: `football-data.org bağlandı! (${count} lig erişilebilir)`,
      };
    } catch (e: any) {
      return { ok: false, message: `Token doğrulanamadı: ${e?.message}` };
    }
  }

  return { ok: false, message: 'Bilinmeyen sağlayıcı.' };
}

async function fetchApiFootballScoreboard(date: Date, config: ApiKeyConfig): Promise<Match[]> {
  const dateStr = formatIsoDate(date);
  const url = `${getApiFootballBase(config)}/fixtures?date=${dateStr}&timezone=Europe/Istanbul`;
  const res = await fetch(url, { headers: getApiFootballHeaders(config) });
  if (!res.ok) throw new Error(`API-Football HTTP ${res.status}`);
  const json = await res.json();

  if (json?.errors && Object.keys(json.errors).length > 0) {
    throw new Error(String(Object.values(json.errors)[0]));
  }

  const list = Array.isArray(json?.response) ? json.response : [];
  const matches: Match[] = list.map((item: any) => {
    const lid = Number(item?.league?.id ?? 0);
    const prio = API_FOOTBALL_PRIORITY[lid];
    const kickoffIso = item?.fixture?.date ?? '';
    const kickoffTime = formatIstanbulTime(kickoffIso);
    const { status, clockDisplay } = mapApiFootballStatus(
      String(item?.fixture?.status?.short ?? 'NS'),
      item?.fixture?.status?.elapsed ?? null,
      kickoffTime
    );

    const htHome = item?.score?.halftime?.home;
    const htAway = item?.score?.halftime?.away;
    const halfTimeScore =
      htHome !== null && htHome !== undefined && htAway !== null && htAway !== undefined
        ? `İY ${htHome}-${htAway}`
        : undefined;

    const homeName = item?.teams?.home?.name || 'Ev Sahibi';
    const awayName = item?.teams?.away?.name || 'Deplasman';

    return {
      id: `af-${item?.fixture?.id}`,
      sport: 'football',
      leagueSlug: `af/${lid}/${item?.league?.season ?? new Date().getFullYear()}`,
      leagueName: prio?.nameTr || item?.league?.name || 'Lig',
      leagueCountry: item?.league?.country || 'Dünya',
      leagueFlag: prio?.flag || '⚽',
      leaguePriority: prio?.priority ?? 50,
      kickoffIso,
      kickoffTime,
      status,
      clockDisplay,
      home: {
        id: String(item?.teams?.home?.id ?? homeName),
        name: homeName,
        shortName: makeShortName(homeName),
        logo: item?.teams?.home?.logo,
        primaryColor: '#0B2239',
        secondaryColor: '#FFFFFF',
      },
      away: {
        id: String(item?.teams?.away?.id ?? awayName),
        name: awayName,
        shortName: makeShortName(awayName),
        logo: item?.teams?.away?.logo,
        primaryColor: '#1E3A5F',
        secondaryColor: '#FFFFFF',
      },
      homeScore: Number(item?.goals?.home ?? 0) || 0,
      awayScore: Number(item?.goals?.away ?? 0) || 0,
      halfTimeScore,
      homeRedCards: 0,
      awayRedCards: 0,
      venue: item?.fixture?.venue?.name || undefined,
    };
  });

  matches.sort((a, b) => {
    if (a.leaguePriority !== b.leaguePriority) return a.leaguePriority - b.leaguePriority;
    const rank = (s: MatchStatus) => (s === 'LIVE' || s === 'HT' ? 0 : s === 'NS' ? 1 : 2);
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    return a.kickoffIso.localeCompare(b.kickoffIso);
  });

  return matches;
}

async function fetchFootballDataScoreboard(date: Date, config: ApiKeyConfig): Promise<Match[]> {
  const dateStr = formatIsoDate(date);
  const url = `https://api.football-data.org/v4/matches?dateFrom=${dateStr}&dateTo=${dateStr}`;
  const res = await fetch(url, {
    headers: { 'X-Auth-Token': config.footballDataKey.trim() },
  });
  if (!res.ok) throw new Error(`football-data.org HTTP ${res.status}`);
  const json = await res.json();
  const list = Array.isArray(json?.matches) ? json.matches : [];

  return list.map((item: any) => {
    const st = String(item?.status ?? 'SCHEDULED');
    const kickoffIso = item?.utcDate ?? '';
    const kickoffTime = formatIstanbulTime(kickoffIso);
    const status: MatchStatus =
      st === 'IN_PLAY'
        ? 'LIVE'
        : st === 'PAUSED'
          ? 'HT'
          : st === 'FINISHED'
            ? 'FT'
            : st === 'POSTPONED' || st === 'CANCELLED'
              ? 'POSTPONED'
              : 'NS';
    const clockDisplay =
      status === 'LIVE'
        ? 'CANLI'
        : status === 'HT'
          ? 'İY'
          : status === 'FT'
            ? 'MS'
            : status === 'POSTPONED'
              ? 'ERT'
              : kickoffTime;

    const htH = item?.score?.halfTime?.home;
    const htA = item?.score?.halfTime?.away;
    const homeName = item?.homeTeam?.shortName || item?.homeTeam?.name || 'Ev Sahibi';
    const awayName = item?.awayTeam?.shortName || item?.awayTeam?.name || 'Deplasman';

    return {
      id: `fd-${item.id}`,
      sport: 'football',
      leagueSlug: `fd/${item?.competition?.code || item?.competition?.id || 'CL'}`,
      leagueName: item?.competition?.name || 'Avrupa Ligi',
      leagueCountry: item?.area?.name || 'Avrupa',
      leagueFlag: '⚽',
      leaguePriority: item?.competition?.code === 'CL' ? 2 : 10,
      kickoffIso,
      kickoffTime,
      status,
      clockDisplay,
      home: {
        id: String(item?.homeTeam?.id ?? homeName),
        name: homeName,
        shortName: item?.homeTeam?.tla || makeShortName(homeName),
        logo: item?.homeTeam?.crest,
        primaryColor: '#0B2239',
        secondaryColor: '#FFFFFF',
      },
      away: {
        id: String(item?.awayTeam?.id ?? awayName),
        name: awayName,
        shortName: item?.awayTeam?.tla || makeShortName(awayName),
        logo: item?.awayTeam?.crest,
        primaryColor: '#1E3A5F',
        secondaryColor: '#FFFFFF',
      },
      homeScore: Number(item?.score?.fullTime?.home ?? 0) || 0,
      awayScore: Number(item?.score?.fullTime?.away ?? 0) || 0,
      halfTimeScore:
        htH !== null && htH !== undefined && htA !== null && htA !== undefined
          ? `İY ${htH}-${htA}`
          : undefined,
      homeRedCards: 0,
      awayRedCards: 0,
      venue: item?.venue || undefined,
    };
  });
}

export async function fetchMatchesUnified(
  sport: SportType,
  date: Date,
  config: ApiKeyConfig
): Promise<{ matches: Match[]; activeSourceLabel: string; warning?: string }> {
  // Basketball & Tennis always use ESPN live feed unless football-specific provider is chosen
  if (sport !== 'football' || config.provider === 'espn') {
    const matches = await fetchEspnScoreboard(sport, date);
    return { matches, activeSourceLabel: 'Ücretsiz Canlı Akış (ESPN)' };
  }

  if (config.provider === 'api-football') {
    if (!config.apiFootballKey.trim()) {
      const matches = await fetchEspnScoreboard(sport, date);
      return {
        matches,
        activeSourceLabel: 'Ücretsiz Canlı Akış (API-Football anahtarı girilmedi)',
      };
    }
    try {
      const matches = await fetchApiFootballScoreboard(date, config);
      return { matches, activeSourceLabel: 'API-Football v3' };
    } catch (err: any) {
      if (config.autoFallbackToFree) {
        const matches = await fetchEspnScoreboard(sport, date);
        return {
          matches,
          activeSourceLabel: 'Ücretsiz Akış (Yedek)',
          warning: `API-Football hatası (${err?.message}), otomatik yedek akışa geçildi.`,
        };
      }
      throw err;
    }
  }

  if (config.provider === 'football-data') {
    if (!config.footballDataKey.trim()) {
      const matches = await fetchEspnScoreboard(sport, date);
      return {
        matches,
        activeSourceLabel: 'Ücretsiz Canlı Akış (football-data anahtarı girilmedi)',
      };
    }
    try {
      const matches = await fetchFootballDataScoreboard(date, config);
      return { matches, activeSourceLabel: 'football-data.org v4' };
    } catch (err: any) {
      if (config.autoFallbackToFree) {
        const matches = await fetchEspnScoreboard(sport, date);
        return {
          matches,
          activeSourceLabel: 'Ücretsiz Akış (Yedek)',
          warning: `football-data.org hatası (${err?.message}), otomatik yedek akışa geçildi.`,
        };
      }
      throw err;
    }
  }

  const matches = await fetchEspnScoreboard(sport, date);
  return { matches, activeSourceLabel: 'Ücretsiz Canlı Akış (ESPN)' };
}

function parseApiFootballLineup(raw: any): TeamLineup | undefined {
  if (!raw) return undefined;
  const mapPlayer = (entry: any, starter: boolean): LineupPlayer => ({
    id: String(entry?.player?.id ?? Math.random()),
    number: String(entry?.player?.number ?? '-'),
    name: entry?.player?.name || 'Oyuncu',
    position: entry?.player?.pos || '',
    starter,
  });
  return {
    formation: raw.formation || '4-2-3-1',
    starters: (Array.isArray(raw.startXI) ? raw.startXI : []).map((x: any) => mapPlayer(x, true)),
    bench: (Array.isArray(raw.substitutes) ? raw.substitutes : []).map((x: any) => mapPlayer(x, false)),
  };
}

export async function fetchMatchDetailUnified(
  leagueSlug: string,
  matchId: string,
  homeTeamId: string,
  config: ApiKeyConfig
): Promise<MatchDetailData> {
  // API-Football match detail
  if (matchId.startsWith('af-') && config.apiFootballKey.trim()) {
    const fixtureId = matchId.replace('af-', '');
    const base = getApiFootballBase(config);
    const headers = getApiFootballHeaders(config);
    const [, leagueIdStr, seasonStr] = leagueSlug.split('/');

    const [evRes, stRes, luRes, tblRes] = await Promise.allSettled([
      fetch(`${base}/fixtures/events?fixture=${fixtureId}`, { headers }).then((r) => r.json()),
      fetch(`${base}/fixtures/statistics?fixture=${fixtureId}`, { headers }).then((r) => r.json()),
      fetch(`${base}/fixtures/lineups?fixture=${fixtureId}`, { headers }).then((r) => r.json()),
      leagueIdStr && seasonStr
        ? fetch(`${base}/standings?league=${leagueIdStr}&season=${seasonStr}`, { headers }).then((r) => r.json())
        : Promise.resolve(null),
    ]);

    const events: MatchEvent[] = [];
    if (evRes.status === 'fulfilled' && Array.isArray(evRes.value?.response)) {
      evRes.value.response.forEach((ev: any, idx: number) => {
        const t = String(ev?.type ?? '').toLowerCase();
        const d = String(ev?.detail ?? '').toLowerCase();
        const side: 'home' | 'away' = String(ev?.team?.id) === homeTeamId ? 'home' : 'away';
        let type: MatchEvent['type'] = 'info';
        if (t === 'goal') {
          type = d.includes('own') ? 'own_goal' : d.includes('penalty') ? 'penalty' : 'goal';
        } else if (t === 'card') {
          type = d.includes('red') ? 'red' : 'yellow';
        } else if (t === 'subst') {
          type = 'sub';
        }
        const elapsed = ev?.time?.elapsed ? `${ev.time.elapsed}${ev?.time?.extra ? `+${ev.time.extra}` : ''}'` : '';
        events.push({
          id: `afe-${idx}`,
          minute: elapsed,
          side,
          type,
          player: ev?.player?.name || '',
          detail: ev?.assist?.name ? (type === 'sub' ? `Çıkan: ${ev.assist.name}` : `Asist: ${ev.assist.name}`) : ev?.detail,
        });
      });
    }

    const stats: MatchStatItem[] = [];
    if (stRes.status === 'fulfilled' && Array.isArray(stRes.value?.response) && stRes.value.response.length >= 2) {
      const hStats = stRes.value.response[0]?.statistics ?? [];
      const aStats = stRes.value.response[1]?.statistics ?? [];
      hStats.forEach((hs: any, i: number) => {
        const as = aStats[i];
        const hv = String(hs?.value ?? 0);
        const av = String(as?.value ?? 0);
        stats.push({
          label: String(hs?.type ?? ''),
          home: hv,
          away: av,
          homeNum: parseFloat(hv.replace('%', '')) || 0,
          awayNum: parseFloat(av.replace('%', '')) || 0,
        });
      });
    }

    let homeLineup: TeamLineup | undefined;
    let awayLineup: TeamLineup | undefined;
    if (luRes.status === 'fulfilled' && Array.isArray(luRes.value?.response)) {
      const arr = luRes.value.response;
      const hL = arr.find((r: any) => String(r?.team?.id) === homeTeamId) ?? arr[0];
      const aL = arr.find((r: any) => r !== hL) ?? arr[1];
      homeLineup = parseApiFootballLineup(hL);
      awayLineup = parseApiFootballLineup(aL);
    }

    const standings: StandingsRow[] = [];
    if (tblRes.status === 'fulfilled') {
      const table = tblRes.value?.response?.[0]?.league?.standings?.[0];
      if (Array.isArray(table)) {
        table.forEach((row: any) => {
          standings.push({
            rank: Number(row.rank ?? 0),
            team: {
              id: String(row?.team?.id ?? row.rank),
              name: row?.team?.name || 'Takım',
              shortName: makeShortName(row?.team?.name || 'TKM'),
              logo: row?.team?.logo,
              primaryColor: '#0B2239',
              secondaryColor: '#FFFFFF',
            },
            played: Number(row?.all?.played ?? 0),
            won: Number(row?.all?.win ?? 0),
            drawn: Number(row?.all?.draw ?? 0),
            lost: Number(row?.all?.lose ?? 0),
            gf: Number(row?.all?.goals?.for ?? 0),
            ga: Number(row?.all?.goals?.against ?? 0),
            gd: String(row?.goalsDiff ?? 0),
            points: Number(row?.points ?? 0),
          });
        });
      }
    }

    const odds: MatchOdds | undefined = undefined;
    return {
      matchId,
      events,
      stats,
      homeLineup,
      awayLineup,
      homeLastFive: [],
      awayLastFive: [],
      odds,
      standings,
    };
  }

  // football-data.org match detail
  if (matchId.startsWith('fd-') && config.footballDataKey.trim()) {
    const fdId = matchId.replace('fd-', '');
    const res = await fetch(`https://api.football-data.org/v4/matches/${fdId}`, {
      headers: { 'X-Auth-Token': config.footballDataKey.trim() },
    });
    if (!res.ok) throw new Error(`football-data.org HTTP ${res.status}`);
    const m = await res.json();
    const events: MatchEvent[] = (Array.isArray(m?.goals) ? m.goals : []).map((g: any, i: number) => ({
      id: `fdg-${i}`,
      minute: g?.minute ? `${g.minute}'` : '',
      side: String(g?.team?.id) === homeTeamId ? 'home' : 'away',
      type: g?.type === 'PENALTY' ? 'penalty' : g?.type === 'OWN' ? 'own_goal' : 'goal',
      player: g?.scorer?.name || 'Gol',
      detail: g?.assist?.name ? `Asist: ${g.assist.name}` : undefined,
    }));
    return {
      matchId,
      venue: m?.venue,
      referee: m?.referees?.[0]?.name,
      events,
      stats: [],
      homeLastFive: [],
      awayLastFive: [],
      standings: [],
    };
  }

  // Default: ESPN live summary
  return fetchEspnMatchDetail(leagueSlug, matchId, homeTeamId);
}

export async function fetchStandingsUnified(
  leagueSlug: string,
  config: ApiKeyConfig
): Promise<{ seasonName: string; groups: { name: string; rows: StandingsRow[] }[] }> {
  // Always works seamlessly via ESPN standings slugs (tur.1, eng.1, esp.1, ita.1, ger.1, fra.1, uefa.champions, nba)
  if (!leagueSlug.startsWith('af/') && !leagueSlug.startsWith('fd/')) {
    return fetchEspnStandings(leagueSlug);
  }
  if (leagueSlug.startsWith('af/') && config.apiFootballKey.trim()) {
    const [, lid, season] = leagueSlug.split('/');
    const res = await fetch(
      `${getApiFootballBase(config)}/standings?league=${lid}&season=${season}`,
      { headers: getApiFootballHeaders(config) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    const groupsArr = json?.response?.[0]?.league?.standings ?? [];
    return {
      seasonName: season || '2026',
      groups: groupsArr.map((tbl: any[], idx: number) => ({
        name: tbl?.[0]?.group || `Grup ${idx + 1}`,
        rows: tbl.map((row: any) => ({
          rank: Number(row.rank ?? 0),
          team: {
            id: String(row?.team?.id ?? row.rank),
            name: row?.team?.name || 'Takım',
            shortName: makeShortName(row?.team?.name || 'TKM'),
            logo: row?.team?.logo,
            primaryColor: '#0B2239',
            secondaryColor: '#FFFFFF',
          },
          played: Number(row?.all?.played ?? 0),
          won: Number(row?.all?.win ?? 0),
          drawn: Number(row?.all?.draw ?? 0),
          lost: Number(row?.all?.lose ?? 0),
          gf: Number(row?.all?.goals?.for ?? 0),
          ga: Number(row?.all?.goals?.against ?? 0),
          gd: String(row?.goalsDiff ?? 0),
          points: Number(row?.points ?? 0),
        })),
      })),
    };
  }
  return fetchEspnStandings('soccer/tur.1');
}
