import { ApiConfig, Match } from '../types/sports';

interface ApiFetchResult {
  matches: Match[] | null;
  source: 'api-football' | 'football-data' | 'simulation';
  message: string;
}

const COLOR_PALETTE = [
  ['#DC2626', '#F8FAFC'],
  ['#1D4ED8', '#FACC15'],
  ['#047857', '#FFFFFF'],
  ['#7C3AED', '#FDE047'],
  ['#EA580C', '#1E293B'],
  ['#0284C7', '#E2E8F0'],
];

function hashColor(name: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  const idx = Math.abs(hash) % COLOR_PALETTE.length;
  return [COLOR_PALETTE[idx][0], COLOR_PALETTE[idx][1]];
}

function makeShortName(name: string): string {
  const clean = name.replace(/[^A-Za-zÇĞİÖŞÜçğıöşü0-9 ]/g, '').trim();
  const parts = clean.split(/\s+/);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[1].slice(0, 2)).toUpperCase();
  }
  return clean.slice(0, 3).toUpperCase() || 'TRB';
}

/**
 * Fetches live/today football fixtures from API-Football (v3) or football-data.org (v4).
 * Automatically falls back cleanly if no API key is configured or rate limit is reached.
 */
export async function fetchHybridMatches(config: ApiConfig): Promise<ApiFetchResult> {
  if (config.provider === 'simulation' || !config.apiKey.trim()) {
    return {
      matches: null,
      source: 'simulation',
      message: 'Canlı Simülasyon Motoru aktif',
    };
  }

  try {
    if (config.provider === 'api-football') {
      const today = new Date().toISOString().slice(0, 10);
      const res = await fetch(
        `https://v3.football.api-sports.io/fixtures?date=${today}&timezone=Europe/Istanbul`,
        {
          headers: {
            'x-apisports-key': config.apiKey.trim(),
          },
        }
      );

      if (!res.ok) {
        throw new Error(`API-Football HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json?.response) ? json.response.slice(0, 25) : [];
      if (list.length === 0) {
        return {
          matches: null,
          source: 'simulation',
          message: 'API-Football bugüne ait maç dönmedi, simülasyon aktif.',
        };
      }

      const mapped: Match[] = list.map((item: any) => {
        const shortStatus = item.fixture?.status?.short ?? 'NS';
        const isLive = ['1H', '2H', 'ET', 'P', 'LIVE'].includes(shortStatus);
        const isHT = shortStatus === 'HT';
        const isFT = ['FT', 'AET', 'PEN'].includes(shortStatus);
        const elapsed = item.fixture?.status?.elapsed ?? 0;

        const homeName = item.teams?.home?.name ?? 'Ev Sahibi';
        const awayName = item.teams?.away?.name ?? 'Deplasman';
        const [hp, hs] = hashColor(homeName);
        const [ap, as] = hashColor(awayName);

        const kickoffDate = item.fixture?.date ? new Date(item.fixture.date) : new Date();
        const kickoffTime = kickoffDate.toLocaleTimeString('tr-TR', {
          hour: '2-digit',
          minute: '2-digit',
        });

        return {
          id: `apif-${item.fixture?.id}`,
          sport: 'football',
          leagueId: `league-${item.league?.id ?? 'other'}`,
          leagueName: item.league?.name ?? 'Futbol Ligi',
          leagueCountry: item.league?.country ?? 'Dünya',
          leagueFlag: '⚽',
          dateOffset: 0,
          kickoffTime,
          status: isLive ? 'LIVE' : isHT ? 'HT' : isFT ? 'FT' : 'NS',
          minute: elapsed,
          clockDisplay: isLive ? `${elapsed}'` : isHT ? 'İY' : isFT ? 'MS' : kickoffTime,
          home: {
            id: `t-${item.teams?.home?.id}`,
            name: homeName,
            shortName: makeShortName(homeName),
            primaryColor: hp,
            secondaryColor: hs,
          },
          away: {
            id: `t-${item.teams?.away?.id}`,
            name: awayName,
            shortName: makeShortName(awayName),
            primaryColor: ap,
            secondaryColor: as,
          },
          homeScore: item.goals?.home ?? 0,
          awayScore: item.goals?.away ?? 0,
          venue: item.fixture?.venue?.name ?? 'Stadyum',
          referee: item.fixture?.referee ?? undefined,
          events: [],
          stats: [],
          odds: { ms1: 2.1, msX: 3.3, ms2: 3.2, over25: 1.85, under25: 1.85, kgVar: 1.75, kgYok: 1.95 },
        };
      });

      return {
        matches: mapped,
        source: 'api-football',
        message: `API-Football bağlandı (${mapped.length} maç)`,
      };
    }

    if (config.provider === 'football-data') {
      const res = await fetch('https://api.football-data.org/v4/matches', {
        headers: {
          'X-Auth-Token': config.apiKey.trim(),
        },
      });

      if (!res.ok) {
        throw new Error(`football-data.org HTTP ${res.status}`);
      }

      const json = await res.json();
      const list = Array.isArray(json?.matches) ? json.matches.slice(0, 25) : [];
      if (list.length === 0) {
        return {
          matches: null,
          source: 'simulation',
          message: 'football-data.org bugüne ait maç dönmedi, simülasyon aktif.',
        };
      }

      const mapped: Match[] = list.map((item: any) => {
        const st = item.status ?? 'SCHEDULED';
        const isLive = st === 'IN_PLAY';
        const isHT = st === 'PAUSED';
        const isFT = st === 'FINISHED';
        const homeName = item.homeTeam?.shortName || item.homeTeam?.name || 'Ev Sahibi';
        const awayName = item.awayTeam?.shortName || item.awayTeam?.name || 'Deplasman';
        const [hp, hs] = hashColor(homeName);
        const [ap, as] = hashColor(awayName);
        const kickoffTime = item.utcDate
          ? new Date(item.utcDate).toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })
          : '20:00';

        return {
          id: `fd-${item.id}`,
          sport: 'football',
          leagueId: `fd-l-${item.competition?.id ?? '0'}`,
          leagueName: item.competition?.name ?? 'Avrupa Ligi',
          leagueCountry: item.area?.name ?? 'Avrupa',
          leagueFlag: '⚽',
          dateOffset: 0,
          kickoffTime,
          status: isLive ? 'LIVE' : isHT ? 'HT' : isFT ? 'FT' : 'NS',
          minute: isLive ? 45 : isFT ? 90 : 0,
          clockDisplay: isLive ? 'CANLI' : isHT ? 'İY' : isFT ? 'MS' : kickoffTime,
          home: {
            id: `fd-t-${item.homeTeam?.id}`,
            name: homeName,
            shortName: item.homeTeam?.tla || makeShortName(homeName),
            primaryColor: hp,
            secondaryColor: hs,
          },
          away: {
            id: `fd-t-${item.awayTeam?.id}`,
            name: awayName,
            shortName: item.awayTeam?.tla || makeShortName(awayName),
            primaryColor: ap,
            secondaryColor: as,
          },
          homeScore: item.score?.fullTime?.home ?? 0,
          awayScore: item.score?.fullTime?.away ?? 0,
          venue: item.venue ?? 'Stadyum',
          events: [],
          stats: [],
          odds: { ms1: 2.05, msX: 3.35, ms2: 3.4, over25: 1.82, under25: 1.9, kgVar: 1.78, kgYok: 1.92 },
        };
      });

      return {
        matches: mapped,
        source: 'football-data',
        message: `football-data.org bağlandı (${mapped.length} maç)`,
      };
    }
  } catch (err: any) {
    return {
      matches: null,
      source: 'simulation',
      message: `API hatası (${err?.message ?? 'bağlantı'}), canlı simülasyon devrede.`,
    };
  }

  return {
    matches: null,
    source: 'simulation',
    message: 'Canlı Simülasyon Motoru aktif',
  };
}
