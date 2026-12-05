import {
  HeadToHeadMatch,
  LastFiveGame,
  LeagueConfig,
  LineupPlayer,
  Match,
  MatchDetailData,
  MatchEvent,
  MatchOdds,
  MatchStatItem,
  MatchStatus,
  SportType,
  StandingsRow,
  TeamInfo,
  TeamLineup,
} from '../types/sports';

const BASE_SITE = 'https://site.api.espn.com/apis/site/v2/sports';
const BASE_STANDINGS = 'https://site.api.espn.com/apis/v2/sports';

export const FOOTBALL_LEAGUES: LeagueConfig[] = [
  { slug: 'soccer/tur.1', sport: 'football', name: 'Trendyol Süper Lig', country: 'Türkiye', flag: '🇹🇷', priority: 1 },
  { slug: 'soccer/uefa.champions', sport: 'football', name: 'UEFA Şampiyonlar Ligi', country: 'Avrupa', flag: '🇪🇺', priority: 2 },
  { slug: 'soccer/uefa.europa', sport: 'football', name: 'UEFA Avrupa Ligi', country: 'Avrupa', flag: '🇪🇺', priority: 3 },
  { slug: 'soccer/uefa.europa.conf', sport: 'football', name: 'UEFA Konferans Ligi', country: 'Avrupa', flag: '🇪🇺', priority: 4 },
  { slug: 'soccer/eng.1', sport: 'football', name: 'Premier League', country: 'İngiltere', flag: '🏴󠁧󠁢󠁥󠁮󠁧󠁿', priority: 5 },
  { slug: 'soccer/esp.1', sport: 'football', name: 'La Liga', country: 'İspanya', flag: '🇪🇸', priority: 6 },
  { slug: 'soccer/ita.1', sport: 'football', name: 'Serie A', country: 'İtalya', flag: '🇮🇹', priority: 7 },
  { slug: 'soccer/ger.1', sport: 'football', name: 'Bundesliga', country: 'Almanya', flag: '🇩🇪', priority: 8 },
  { slug: 'soccer/fra.1', sport: 'football', name: 'Ligue 1', country: 'Fransa', flag: '🇫🇷', priority: 9 },
  { slug: 'soccer/ned.1', sport: 'football', name: 'Eredivisie', country: 'Hollanda', flag: '🇳🇱', priority: 10 },
  { slug: 'soccer/por.1', sport: 'football', name: 'Liga Portugal', country: 'Portekiz', flag: '🇵🇹', priority: 11 },
];

export const BASKETBALL_LEAGUES: LeagueConfig[] = [
  { slug: 'basketball/nba', sport: 'basketball', name: 'NBA', country: 'ABD', flag: '🏀', priority: 1 },
];

export const TENNIS_LEAGUES: LeagueConfig[] = [
  { slug: 'tennis/atp', sport: 'tennis', name: 'ATP Turu', country: 'Dünya', flag: '🎾', priority: 1 },
  { slug: 'tennis/wta', sport: 'tennis', name: 'WTA Turu', country: 'Dünya', flag: '🎾', priority: 2 },
];

export const ALL_STANDINGS_LEAGUES: LeagueConfig[] = [
  FOOTBALL_LEAGUES[0], // Süper Lig
  FOOTBALL_LEAGUES[4], // Premier League
  FOOTBALL_LEAGUES[5], // La Liga
  FOOTBALL_LEAGUES[6], // Serie A
  FOOTBALL_LEAGUES[7], // Bundesliga
  FOOTBALL_LEAGUES[8], // Ligue 1
  FOOTBALL_LEAGUES[9], // Eredivisie
  FOOTBALL_LEAGUES[10], // Liga Portugal
  FOOTBALL_LEAGUES[1], // Şampiyonlar Ligi
  FOOTBALL_LEAGUES[2], // Avrupa Ligi
  BASKETBALL_LEAGUES[0], // NBA
];

export function formatDateParam(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}${m}${d}`;
}

export function americanToDecimal(raw: string | number | undefined): number | undefined {
  if (raw === undefined || raw === null || raw === '') return undefined;
  const str = String(raw).trim().toUpperCase();
  if (str === 'EVEN' || str === 'EV') return 2.0;
  const num = Number(str.replace('+', ''));
  if (!Number.isFinite(num) || num === 0) return undefined;
  const dec = num > 0 ? 1 + num / 100 : 1 + 100 / Math.abs(num);
  return Number(Math.max(1.02, dec).toFixed(2));
}

function mapFormChars(rawForm?: string): string[] | undefined {
  if (!rawForm) return undefined;
  return rawForm
    .trim()
    .slice(-5)
    .split('')
    .map((c) => {
      const up = c.toUpperCase();
      if (up === 'W') return 'G';
      if (up === 'D') return 'B';
      if (up === 'L') return 'M';
      return up;
    });
}

function normalizeHex(color?: string, fallback = '#0B2239'): string {
  if (!color) return fallback;
  const clean = color.replace('#', '').trim();
  if (/^[0-9A-Fa-f]{6}$/.test(clean)) return `#${clean}`;
  return fallback;
}

function formatIstanbulTime(iso?: string): string {
  if (!iso) return '--:--';
  try {
    return new Date(iso).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '--:--';
  }
}

function parseOdds(comp: any): MatchOdds | undefined {
  const oddObj = comp?.odds?.[0];
  if (!oddObj) return undefined;

  const ml = oddObj.moneyline;
  const ms1 = americanToDecimal(
    ml?.home?.close?.odds ?? ml?.home?.open?.odds ?? oddObj?.homeTeamOdds?.moneyLine
  );
  const ms2 = americanToDecimal(
    ml?.away?.close?.odds ?? ml?.away?.open?.odds ?? oddObj?.awayTeamOdds?.moneyLine
  );
  const msX = americanToDecimal(
    ml?.draw?.close?.odds ?? ml?.draw?.open?.odds ?? oddObj?.drawOdds?.moneyLine
  );

  const overOdd = americanToDecimal(
    oddObj?.total?.over?.close?.odds ?? oddObj?.total?.over?.open?.odds
  );
  const underOdd = americanToDecimal(
    oddObj?.total?.under?.close?.odds ?? oddObj?.total?.under?.open?.odds
  );
  const overLine = oddObj?.overUnder ? String(oddObj.overUnder) : undefined;

  if (!ms1 && !ms2 && !overOdd) return undefined;

  return {
    provider: oddObj?.provider?.displayName || oddObj?.provider?.name || 'Canlı Piyasa',
    ms1,
    msX,
    ms2,
    overLine,
    overOdd,
    underOdd,
    spreadDetail: oddObj?.details,
    isLiveMarket: true,
  };
}

function mapMatchStatus(
  evStatus: any,
  sport: SportType,
  kickoffTime: string
): { status: MatchStatus; clockDisplay: string } {
  const typeName = String(evStatus?.type?.name ?? '');
  const state = String(evStatus?.type?.state ?? 'pre');
  const shortDetail = String(evStatus?.type?.shortDetail ?? '');
  const displayClock = String(evStatus?.displayClock ?? '');

  if (typeName.includes('POSTPONED') || typeName.includes('CANCELED')) {
    return { status: 'POSTPONED', clockDisplay: 'ERT' };
  }
  if (typeName === 'STATUS_HALFTIME' || shortDetail === 'HT') {
    return { status: 'HT', clockDisplay: 'İY' };
  }
  if (state === 'post' || evStatus?.type?.completed) {
    return { status: 'FT', clockDisplay: 'MS' };
  }
  if (state === 'in') {
    if (sport === 'football') {
      const clock = displayClock || shortDetail || 'CANLI';
      return { status: 'LIVE', clockDisplay: clock.replace(/\s+/g, '') };
    }
    if (sport === 'basketball') {
      const p = evStatus?.period ? `Ç${evStatus.period}` : '';
      return { status: 'LIVE', clockDisplay: p ? `${p} ${displayClock}` : displayClock || 'CANLI' };
    }
    return { status: 'LIVE', clockDisplay: shortDetail || 'CANLI' };
  }
  return { status: 'NS', clockDisplay: kickoffTime };
}

function parseTeam(compTeam: any): TeamInfo {
  const t = compTeam?.team ?? {};
  const name = t.shortDisplayName || t.displayName || t.name || 'Takım';
  return {
    id: String(t.id ?? name),
    name,
    shortName: String(t.abbreviation || name.slice(0, 3)).toUpperCase(),
    logo: t.logo || t.logos?.[0]?.href,
    primaryColor: normalizeHex(t.color, '#16324F'),
    secondaryColor: normalizeHex(t.alternateColor, '#FFFFFF'),
    form: mapFormChars(compTeam?.form),
  };
}

function computeSoccerHalfTime(
  comp: any,
  homeId: string,
  awayId: string,
  status: MatchStatus
): string | undefined {
  if (status === 'NS' || status === 'POSTPONED') return undefined;
  const details = Array.isArray(comp?.details) ? comp.details : [];
  let h = 0;
  let a = 0;
  details.forEach((d: any) => {
    if (!d?.scoringPlay) return;
    const sec = Number(d?.clock?.value ?? 0);
    const disp = String(d?.clock?.displayValue ?? '');
    const isFirstHalf = sec <= 2700 || disp.startsWith('45+');
    if (isFirstHalf) {
      const tid = String(d?.team?.id ?? '');
      if (tid === homeId) h += 1;
      else if (tid === awayId) a += 1;
    }
  });
  return `İY ${h}-${a}`;
}

function countRedCards(comp: any, teamId: string): number {
  const details = Array.isArray(comp?.details) ? comp.details : [];
  return details.filter((d: any) => d?.redCard && String(d?.team?.id ?? '') === teamId).length;
}

function parseScoreboardEvents(json: any, league: LeagueConfig): Match[] {
  const events = Array.isArray(json?.events) ? json.events : [];
  const results: Match[] = [];

  if (league.sport === 'tennis') {
    events.forEach((ev: any) => {
      const tournamentName = ev?.name || league.name;
      const groupings = Array.isArray(ev?.groupings) ? ev.groupings : [];
      groupings.forEach((grp: any) => {
        const comps = Array.isArray(grp?.competitions) ? grp.competitions : [];
        comps.forEach((comp: any) => {
          const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
          if (competitors.length < 2) return;
          const cHome = competitors[0];
          const cAway = competitors[1];
          const kickoffTime = formatIstanbulTime(comp?.date || ev?.date);
          const { status, clockDisplay } = mapMatchStatus(
            comp?.status || ev?.status,
            'tennis',
            kickoffTime
          );

          const hSets = Array.isArray(cHome?.linescores) ? cHome.linescores : [];
          const aSets = Array.isArray(cAway?.linescores) ? cAway.linescores : [];
          let hWon = 0;
          let aWon = 0;
          const periodScores = hSets.map((ls: any, idx: number) => {
            const hv = Number(ls?.value ?? 0);
            const av = Number(aSets[idx]?.value ?? 0);
            if (hv > av && hv >= 6) hWon += 1;
            if (av > hv && av >= 6) aWon += 1;
            return { label: `S${idx + 1}`, home: String(hv), away: String(av) };
          });

          results.push({
            id: String(comp?.id || `${ev.id}-${results.length}`),
            sport: 'tennis',
            leagueSlug: league.slug,
            leagueName: tournamentName,
            leagueCountry: league.country,
            leagueFlag: league.flag,
            leaguePriority: league.priority,
            kickoffIso: comp?.date || ev?.date || '',
            kickoffTime,
            status,
            clockDisplay,
            home: {
              id: String(cHome?.athlete?.id ?? cHome?.id ?? 'p1'),
              name: cHome?.athlete?.shortName || cHome?.athlete?.displayName || 'Oyuncu 1',
              shortName: (cHome?.athlete?.shortName || 'P1').slice(0, 3).toUpperCase(),
              logo: cHome?.athlete?.flag?.href,
              primaryColor: '#0B2239',
              secondaryColor: '#00A859',
            },
            away: {
              id: String(cAway?.athlete?.id ?? cAway?.id ?? 'p2'),
              name: cAway?.athlete?.shortName || cAway?.athlete?.displayName || 'Oyuncu 2',
              shortName: (cAway?.athlete?.shortName || 'P2').slice(0, 3).toUpperCase(),
              logo: cAway?.athlete?.flag?.href,
              primaryColor: '#1E3A5F',
              secondaryColor: '#F5A600',
            },
            homeScore: hWon,
            awayScore: aWon,
            homeRedCards: 0,
            awayRedCards: 0,
            periodScores,
            venue: comp?.venue?.fullName || tournamentName,
          });
        });
      });
    });
    return results;
  }

  events.forEach((ev: any) => {
    const comp = ev?.competitions?.[0];
    const competitors = Array.isArray(comp?.competitors) ? comp.competitors : [];
    const cHome = competitors.find((c: any) => c.homeAway === 'home') ?? competitors[0];
    const cAway = competitors.find((c: any) => c.homeAway === 'away') ?? competitors[1];
    if (!cHome || !cAway) return;

    const home = parseTeam(cHome);
    const away = parseTeam(cAway);
    const kickoffTime = formatIstanbulTime(ev?.date);
    const { status, clockDisplay } = mapMatchStatus(ev?.status, league.sport, kickoffTime);

    const periodScores =
      league.sport === 'basketball' && Array.isArray(cHome?.linescores)
        ? cHome.linescores.map((ls: any, idx: number) => ({
            label: `${idx + 1}.Ç`,
            home: String(ls?.displayValue ?? ls?.value ?? 0),
            away: String(
              cAway?.linescores?.[idx]?.displayValue ?? cAway?.linescores?.[idx]?.value ?? 0
            ),
          }))
        : undefined;

    results.push({
      id: String(ev.id),
      sport: league.sport,
      leagueSlug: league.slug,
      leagueName: league.name,
      leagueCountry: league.country,
      leagueFlag: league.flag,
      leaguePriority: league.priority,
      kickoffIso: ev?.date ?? '',
      kickoffTime,
      status,
      clockDisplay,
      home,
      away,
      homeScore: Number(cHome?.score ?? 0) || 0,
      awayScore: Number(cAway?.score ?? 0) || 0,
      halfTimeScore:
        league.sport === 'football'
          ? computeSoccerHalfTime(comp, home.id, away.id, status)
          : undefined,
      homeRedCards: league.sport === 'football' ? countRedCards(comp, home.id) : 0,
      awayRedCards: league.sport === 'football' ? countRedCards(comp, away.id) : 0,
      periodScores,
      venue: comp?.venue?.fullName,
      odds: parseOdds(comp),
    });
  });

  return results;
}

export async function fetchScoreboardForDate(sport: SportType, date: Date): Promise<Match[]> {
  const dateStr = formatDateParam(date);
  const leagues =
    sport === 'football'
      ? FOOTBALL_LEAGUES
      : sport === 'basketball'
        ? BASKETBALL_LEAGUES
        : TENNIS_LEAGUES;

  const responses = await Promise.allSettled(
    leagues.map(async (lg) => {
      const url = `${BASE_SITE}/${lg.slug}/scoreboard?dates=${dateStr}`;
      const res = await fetch(url);
      if (!res.ok) return [] as Match[];
      const json = await res.json();
      return parseScoreboardEvents(json, lg);
    })
  );

  const all: Match[] = [];
  responses.forEach((r) => {
    if (r.status === 'fulfilled') all.push(...r.value);
  });

  all.sort((a, b) => {
    if (a.leaguePriority !== b.leaguePriority) return a.leaguePriority - b.leaguePriority;
    const rank = (s: MatchStatus) => (s === 'LIVE' || s === 'HT' ? 0 : s === 'NS' ? 1 : 2);
    if (rank(a.status) !== rank(b.status)) return rank(a.status) - rank(b.status);
    return a.kickoffIso.localeCompare(b.kickoffIso);
  });

  return all;
}

const STAT_LABEL_TR: Record<string, string> = {
  possessionPct: 'Topla Oynama (%)',
  totalShots: 'Toplam Şut',
  shotsOnTarget: 'İsabetli Şut',
  wonCorners: 'Korner',
  foulsCommitted: 'Faul',
  offsides: 'Ofsayt',
  yellowCards: 'Sarı Kart',
  redCards: 'Kırmızı Kart',
  saves: 'Kaleci Kurtarışı',
  accuratePasses: 'İsabetli Pas',
  passPct: 'Pas İsabeti (%)',
  fieldGoalPct: 'Saha İçi İsabet (%)',
  threePointFieldGoalPct: '3 Sayı İsabet (%)',
  freeThrowPct: 'Serbest Atış (%)',
  totalRebounds: 'Toplam Ribaund',
  assists: 'Asist',
  steals: 'Top Çalma',
  blocks: 'Blok',
  turnovers: 'Top Kaybı',
};

function parseRoster(rosterObj: any): TeamLineup | undefined {
  if (!rosterObj || !Array.isArray(rosterObj.roster)) return undefined;
  const players: LineupPlayer[] = rosterObj.roster.map((p: any) => {
    const stats = Array.isArray(p.stats) ? p.stats : [];
    const getStat = (n: string) => Number(stats.find((s: any) => s.name === n)?.value ?? 0);
    return {
      id: String(p?.athlete?.id ?? Math.random()),
      number: String(p?.jersey ?? '-'),
      name: p?.athlete?.shortName || p?.athlete?.displayName || 'Oyuncu',
      position: String(p?.position?.abbreviation || ''),
      formationPlace: p?.formationPlace ? Number(p.formationPlace) : undefined,
      starter: Boolean(p?.starter),
      hasGoal: getStat('totalGoals') > 0,
      hasYellow: getStat('yellowCards') > 0,
      hasRed: getStat('redCards') > 0,
      subbedIn: Boolean(p?.subbedIn),
      subbedOut: Boolean(p?.subbedOut),
    };
  });

  return {
    formation: rosterObj.formation || '4-2-3-1',
    starters: players.filter((p) => p.starter),
    bench: players.filter((p) => !p.starter),
  };
}

function parseLastFive(teamEntry: any): LastFiveGame[] {
  const events = Array.isArray(teamEntry?.events) ? teamEntry.events : [];
  return events.slice(0, 5).map((ev: any) => {
    const resRaw = String(ev?.gameResult ?? '').toUpperCase();
    const result: 'G' | 'B' | 'M' = resRaw === 'W' ? 'G' : resRaw === 'D' ? 'B' : 'M';
    return {
      date: ev?.gameDate
        ? new Date(ev.gameDate).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' })
        : '',
      opponent: ev?.opponent?.shortDisplayName || ev?.opponent?.displayName || 'Rakip',
      opponentLogo: ev?.opponent?.logo,
      score: ev?.score || '-',
      result,
      isHome: ev?.atVs === 'vs',
    };
  });
}

function parseSeasonSeriesH2H(seriesRaw: any): HeadToHeadMatch[] {
  const arr = Array.isArray(seriesRaw) ? seriesRaw : seriesRaw ? [seriesRaw] : [];
  const list: HeadToHeadMatch[] = [];
  arr.forEach((s: any) => {
    const events = Array.isArray(s?.events) ? s.events : [];
    events.slice(0, 6).forEach((ev: any) => {
      const comps = Array.isArray(ev?.competitors) ? ev.competitors : [];
      const h = comps.find((c: any) => c.homeAway === 'home') ?? comps[0];
      const a = comps.find((c: any) => c.homeAway === 'away') ?? comps[1];
      if (!h || !a) return;
      list.push({
        id: String(ev.id ?? Math.random()),
        date: ev?.date
          ? new Date(ev.date).toLocaleDateString('tr-TR', {
              day: '2-digit',
              month: '2-digit',
              year: '2-digit',
            })
          : '',
        competition: ev?.competitionName || 'Karşılaşma',
        homeName: h?.team?.displayName || h?.team?.abbreviation || 'Ev',
        awayName: a?.team?.displayName || a?.team?.abbreviation || 'Dep',
        homeLogo: h?.team?.logo,
        awayLogo: a?.team?.logo,
        homeScore: Number(h?.score ?? 0) || 0,
        awayScore: Number(a?.score ?? 0) || 0,
      });
    });
  });
  return list;
}

export function parseStandingsEntries(entries: any[], isBasketball: boolean): StandingsRow[] {
  const rows: StandingsRow[] = entries.map((entry: any, index: number) => {
    const stats = Array.isArray(entry?.stats) ? entry.stats : [];
    const getVal = (n: string) => stats.find((s: any) => s.name === n);
    const rawRank = Number(getVal('rank')?.value ?? getVal('playoffSeed')?.value ?? 0);
    const played = Number(
      getVal('gamesPlayed')?.value ??
        Number(getVal('wins')?.value ?? 0) + Number(getVal('losses')?.value ?? 0)
    );
    const won = Number(getVal('wins')?.value ?? 0);
    const drawn = Number(getVal('ties')?.value ?? 0);
    const lost = Number(getVal('losses')?.value ?? 0);
    const gf = Number(getVal('pointsFor')?.value ?? 0);
    const ga = Number(getVal('pointsAgainst')?.value ?? 0);
    const gdNum = gf - ga;
    const gd =
      getVal('pointDifferential')?.displayValue ??
      getVal('differential')?.displayValue ??
      (gdNum > 0 ? `+${gdNum}` : String(gdNum));
    const points = isBasketball
      ? won * 2 + lost
      : Number(getVal('points')?.value ?? won * 3 + drawn);

    const noteDesc = String(entry?.note?.description ?? '').toLowerCase();
    let zone: StandingsRow['zone'];
    if (noteDesc.includes('champions')) zone = 'ucl';
    else if (noteDesc.includes('europa league')) zone = 'uel';
    else if (noteDesc.includes('conference')) zone = 'conf';
    else if (noteDesc.includes('relegation')) zone = 'relegation';
    else if (isBasketball && rawRank > 0 && rawRank <= 6) zone = 'playoff';

    return {
      rank: rawRank > 0 ? rawRank : index + 1,
      team: {
        id: String(entry?.team?.id ?? index),
        name: entry?.team?.shortDisplayName || entry?.team?.displayName || 'Takım',
        shortName: String(entry?.team?.abbreviation || 'TKM').toUpperCase(),
        logo: entry?.team?.logos?.[0]?.href || entry?.team?.logo,
        primaryColor: normalizeHex(entry?.team?.color, '#133150'),
        secondaryColor: '#FFFFFF',
      },
      played,
      won,
      drawn,
      lost,
      gf,
      ga,
      gd,
      points,
      note: entry?.note?.description,
      zone,
    };
  });

  // Ensure proper ranking order even if API omits rank field
  rows.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (b.points !== a.points) return b.points - a.points;
    return b.gf - b.ga - (a.gf - a.ga);
  });

  return rows.map((r, idx) => ({
    ...r,
    rank: idx + 1,
    zone:
      r.zone ??
      (isBasketball
        ? idx < 6
          ? 'playoff'
          : undefined
        : idx < 2
          ? 'ucl'
          : idx < 4
            ? 'uel'
            : rows.length >= 12 && idx >= rows.length - 3
              ? 'relegation'
              : undefined),
  }));
}

export async function fetchLeagueStandings(leagueSlug: string): Promise<{
  seasonName: string;
  groups: { name: string; rows: StandingsRow[] }[];
}> {
  const url = `${BASE_STANDINGS}/${leagueSlug}/standings`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Puan durumu alınamadı (HTTP ${res.status})`);
  }
  const json = await res.json();
  const isBasketball = leagueSlug.startsWith('basketball');
  const children = Array.isArray(json?.children) ? json.children : [];

  if (children.length > 0) {
    return {
      seasonName: json?.seasons?.[0]?.displayName || 'Canlı Sezon',
      groups: children.map((ch: any) => ({
        name: ch?.name || 'Genel Sıralama',
        rows: parseStandingsEntries(ch?.standings?.entries ?? [], isBasketball),
      })),
    };
  }

  return {
    seasonName: 'Canlı Sezon',
    groups: [
      {
        name: 'Genel Sıralama',
        rows: parseStandingsEntries(json?.standings?.entries ?? [], isBasketball),
      },
    ],
  };
}

export async function fetchMatchDetail(
  leagueSlug: string,
  matchId: string,
  homeTeamId: string
): Promise<MatchDetailData> {
  const url = `${BASE_SITE}/${leagueSlug}/summary?event=${matchId}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Maç detayı alınamadı (HTTP ${res.status})`);
  }
  const sum = await res.json();
  const isBasketball = leagueSlug.startsWith('basketball');

  // 1. Events
  const rawEvents = Array.isArray(sum?.keyEvents) ? sum.keyEvents : [];
  const events: MatchEvent[] = [];
  rawEvents.forEach((ev: any) => {
    const typeText = String(ev?.type?.text ?? '').toLowerCase();
    const isGoal = Boolean(ev?.scoringPlay) || typeText.includes('goal');
    const isYellow = typeText.includes('yellow');
    const isRed = typeText.includes('red');
    const isSub = typeText.includes('substitution');
    if (!isGoal && !isYellow && !isRed && !isSub) return;

    const tid = String(ev?.team?.id ?? '');
    const side: 'home' | 'away' = tid === homeTeamId ? 'home' : 'away';
    const participants = Array.isArray(ev?.participants) ? ev.participants : [];
    const mainPlayer =
      participants[0]?.athlete?.shortName ||
      participants[0]?.athlete?.displayName ||
      ev?.shortText ||
      ev?.text ||
      '';
    const secondPlayer =
      participants[1]?.athlete?.shortName || participants[1]?.athlete?.displayName;

    let type: MatchEvent['type'] = 'info';
    if (isGoal) {
      if (typeText.includes('own')) type = 'own_goal';
      else if (typeText.includes('penalty')) type = 'penalty';
      else type = 'goal';
    } else if (isRed) type = 'red';
    else if (isYellow) type = 'yellow';
    else if (isSub) type = 'sub';

    events.push({
      id: String(ev.id ?? Math.random()),
      minute: ev?.clock?.displayValue || '',
      side,
      type,
      player: mainPlayer,
      detail:
        isSub && secondPlayer
          ? `Çıkan: ${secondPlayer}`
          : isGoal && secondPlayer
            ? `Asist: ${secondPlayer}`
            : type === 'penalty'
              ? 'Penaltı'
              : type === 'own_goal'
                ? 'Kendi Kalesine'
                : undefined,
    });
  });

  // 2. Boxscore Stats
  const bTeams = Array.isArray(sum?.boxscore?.teams) ? sum.boxscore.teams : [];
  const homeBox =
    bTeams.find((t: any) => t.homeAway === 'home' || String(t?.team?.id) === homeTeamId) ??
    bTeams[0];
  const awayBox = bTeams.find((t: any) => t !== homeBox) ?? bTeams[1];

  const stats: MatchStatItem[] = [];
  if (homeBox?.statistics && awayBox?.statistics) {
    Object.keys(STAT_LABEL_TR).forEach((key) => {
      const hs = homeBox.statistics.find((s: any) => s.name === key);
      const as = awayBox.statistics.find((s: any) => s.name === key);
      if (hs && as) {
        stats.push({
          label: STAT_LABEL_TR[key],
          home: String(hs.displayValue ?? '0'),
          away: String(as.displayValue ?? '0'),
          homeNum: parseFloat(String(hs.displayValue ?? '0').replace('%', '')) || 0,
          awayNum: parseFloat(String(as.displayValue ?? '0').replace('%', '')) || 0,
        });
      }
    });
  }

  // 3. Rosters / Lineups
  const rosters = Array.isArray(sum?.rosters) ? sum.rosters : [];
  const homeRosterObj = rosters.find((r: any) => r.homeAway === 'home') ?? rosters[0];
  const awayRosterObj = rosters.find((r: any) => r.homeAway === 'away') ?? rosters[1];

  // 4. Last 5 Games
  const lastFiveArr = Array.isArray(sum?.lastFiveGames) ? sum.lastFiveGames : [];
  const homeL5Obj =
    lastFiveArr.find((x: any) => String(x?.team?.id) === homeTeamId) ?? lastFiveArr[0];
  const awayL5Obj = lastFiveArr.find((x: any) => x !== homeL5Obj) ?? lastFiveArr[1];

  // 5. Head-to-Head (seasonseries)
  const headToHead = parseSeasonSeriesH2H(sum?.seasonseries);

  // 6. Standings (embedded OR live fallback to /standings endpoint)
  const stGroup = sum?.standings?.groups?.[0]?.standings?.entries ?? [];
  let standings = parseStandingsEntries(stGroup, isBasketball);
  if (standings.length === 0) {
    try {
      const fullSt = await fetchLeagueStandings(leagueSlug);
      standings = fullSt.groups[0]?.rows ?? [];
    } catch {
      // ignore
    }
  }

  // 7. Odds
  const odds = parseOdds({ odds: sum?.odds ?? sum?.pickcenter });

  return {
    matchId,
    venue: sum?.gameInfo?.venue?.fullName,
    city: sum?.gameInfo?.venue?.address?.city,
    attendance: sum?.gameInfo?.attendance,
    referee: sum?.gameInfo?.officials?.[0]?.displayName,
    events,
    stats,
    homeLineup: parseRoster(homeRosterObj),
    awayLineup: parseRoster(awayRosterObj),
    homeLastFive: parseLastFive(homeL5Obj),
    awayLastFive: parseLastFive(awayL5Obj),
    headToHead,
    odds,
    standings,
  };
}
