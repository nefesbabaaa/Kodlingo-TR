import type { RankId } from './ranks';

export type LeagueId =
  | 'bronze'
  | 'silver'
  | 'gold'
  | 'sapphire'
  | 'ruby'
  | 'emerald'
  | 'amethyst'
  | 'pearl'
  | 'obsidian'
  | 'diamond';

export interface LeagueTier {
  id: LeagueId;
  name: string;
  minTotalXp: number;
  accentHex: string;
  secondaryHex: string;
  description: string;
}

export interface LeagueEntry {
  uid: string;
  displayName: string;
  leagueId: LeagueId;
  rankId: RankId;
  weeklyXp: number;
  updatedAtMs?: number;
}

export type LeagueZone = 'promotion' | 'safe' | 'relegation';

export const LEAGUE_TIERS: LeagueTier[] = [
  {
    id: 'bronze',
    name: 'Bronz Ligi',
    minTotalXp: 0,
    accentHex: '#C58B59',
    secondaryHex: '#6F4521',
    description: 'Kodlama yolculuğunun ilk haftalık rekabet ligi.',
  },
  {
    id: 'silver',
    name: 'Gümüş Ligi',
    minTotalXp: 1000,
    accentHex: '#CBD5E1',
    secondaryHex: '#475569',
    description: 'Düzenli pratik yapan öğrencilerin ligi.',
  },
  {
    id: 'gold',
    name: 'Altın Ligi',
    minTotalXp: 2500,
    accentHex: '#FACC15',
    secondaryHex: '#A16207',
    description: 'Temelleri oturtanların mücadele alanı.',
  },
  {
    id: 'sapphire',
    name: 'Safir Ligi',
    minTotalXp: 4500,
    accentHex: '#38BDF8',
    secondaryHex: '#0369A1',
    description: 'Birden fazla kursta ilerleyenlerin ligi.',
  },
  {
    id: 'ruby',
    name: 'Yakut Ligi',
    minTotalXp: 7500,
    accentHex: '#F43F5E',
    secondaryHex: '#9F1239',
    description: 'Hızlı yükselen ve serisini koruyan kodlayıcılar.',
  },
  {
    id: 'emerald',
    name: 'Zümrüt Ligi',
    minTotalXp: 11500,
    accentHex: '#10B981',
    secondaryHex: '#047857',
    description: 'Derin algoritma ve uygulama pratiği seviyesi.',
  },
  {
    id: 'amethyst',
    name: 'Ametist Ligi',
    minTotalXp: 16500,
    accentHex: '#C084FC',
    secondaryHex: '#6B21A8',
    description: 'İleri derslerde ustalaşan seçkin grup.',
  },
  {
    id: 'pearl',
    name: 'İnci Ligi',
    minTotalXp: 22000,
    accentHex: '#F8FAFC',
    secondaryHex: '#64748B',
    description: 'Zirve öncesi son aşamalardan biri.',
  },
  {
    id: 'obsidian',
    name: 'Obsidyen Ligi',
    minTotalXp: 28000,
    accentHex: '#94A3B8',
    secondaryHex: '#1E293B',
    description: 'Ustalık düzeyine ulaşmış kodlayıcılar.',
  },
  {
    id: 'diamond',
    name: 'Elmas Ligi',
    minTotalXp: 34000,
    accentHex: '#67E8F9',
    secondaryHex: '#0E7490',
    description: 'KodLingo’nun en üst prestij ligi.',
  },
];

export function isValidLeagueId(value: unknown): value is LeagueId {
  return typeof value === 'string' && LEAGUE_TIERS.some((t) => t.id === value);
}

export function getLeagueForXp(totalXp: number): { tier: LeagueTier; index: number } {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let index = 0;
  for (let i = LEAGUE_TIERS.length - 1; i >= 0; i--) {
    if (safeXp >= LEAGUE_TIERS[i].minTotalXp) {
      index = i;
      break;
    }
  }
  return { tier: LEAGUE_TIERS[index], index };
}

/** ISO week identifier in UTC (e.g. "2026-W51"), resets every Monday 00:00 UTC. */
export function getCurrentWeekId(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86_400_000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

export function getWeekResetCountdown(date: Date = new Date()): {
  days: number;
  hours: number;
  minutes: number;
  formatted: string;
} {
  const dayOfWeek = date.getUTCDay() || 7; // Mon=1 .. Sun=7
  const daysUntilNextMonday = 8 - dayOfWeek;
  const nextMonday = new Date(
    Date.UTC(
      date.getUTCFullYear(),
      date.getUTCMonth(),
      date.getUTCDate() + daysUntilNextMonday,
      0,
      0,
      0,
      0,
    ),
  );
  const diffMs = Math.max(0, nextMonday.getTime() - date.getTime());
  const totalMinutes = Math.floor(diffMs / 60_000);
  const days = Math.floor(totalMinutes / 1440);
  const hours = Math.floor((totalMinutes % 1440) / 60);
  const minutes = totalMinutes % 60;

  return {
    days,
    hours,
    minutes,
    formatted: `${days}g ${hours}s ${minutes}dk`,
  };
}

export function sortLeagueEntries(entries: LeagueEntry[]): LeagueEntry[] {
  return [...entries].sort((a, b) => {
    if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
    return a.displayName.localeCompare(b.displayName, 'tr');
  });
}

export interface ZoneBoundaries {
  /** Last 1-based position in the Promotion Zone (0 if no promotion, e.g. Elmas Ligi or solo). */
  promotionEnd: number;
  /** First 1-based position in the Relegation Zone (null if no relegation, e.g. Bronz Ligi or small league). */
  relegationStart: number | null;
}

export function getZoneBoundaries(
  totalPlayers: number,
  leagueIndex: number,
): ZoneBoundaries {
  if (totalPlayers <= 1) {
    return { promotionEnd: 0, relegationStart: null };
  }

  const promotionEnd =
    leagueIndex < LEAGUE_TIERS.length - 1
      ? Math.max(1, Math.min(5, Math.ceil(totalPlayers * 0.3)))
      : 0;

  let relegationStart: number | null = null;
  if (leagueIndex > 0 && totalPlayers >= 6) {
    const relegateCount = Math.max(1, Math.min(5, Math.floor(totalPlayers * 0.2)));
    const candidate = totalPlayers - relegateCount + 1;
    if (candidate > promotionEnd) {
      relegationStart = candidate;
    }
  }

  return { promotionEnd, relegationStart };
}

export function getZoneForPosition(
  positionOneBased: number,
  totalPlayers: number,
  leagueIndex: number,
): LeagueZone {
  const { promotionEnd, relegationStart } = getZoneBoundaries(totalPlayers, leagueIndex);
  if (promotionEnd > 0 && positionOneBased <= promotionEnd) return 'promotion';
  if (relegationStart !== null && positionOneBased >= relegationStart) return 'relegation';
  return 'safe';
}
