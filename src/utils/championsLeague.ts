import { getCurrentWeekId, sortLeagueEntries, type LeagueEntry } from './leagues';

export type ChampionsSlotSource = 'diamond_top5' | 'immortal_radiant_top5';

export interface ChampionsRosterEntry extends LeagueEntry {
  source: ChampionsSlotSource;
}

export interface ChampionsRoster {
  diamondSlots: ChampionsRosterEntry[];
  rankSlots: ChampionsRosterEntry[];
  combined: ChampionsRosterEntry[];
}

export const CHAMPIONS_MAX_FROM_DIAMOND = 5;
export const CHAMPIONS_MAX_FROM_HIGH_RANK = 5;

/**
 * Selects the 1-week Champions League roster strictly from real entries:
 * - Up to 5 top players from the highest league ('diamond' / Elmas Ligi)
 * - Up to 5 top unique players from Immortal or Radiant ranks ('immortal' | 'radiant')
 */
export function selectChampionsRoster(
  diamondEntries: LeagueEntry[],
  highRankEntries: LeagueEntry[],
): ChampionsRoster {
  const sortedDiamond = sortLeagueEntries(
    diamondEntries.filter((e) => e.leagueId === 'diamond'),
  );

  const usedUids = new Set<string>();
  const diamondSlots: ChampionsRosterEntry[] = [];
  for (const entry of sortedDiamond) {
    if (usedUids.has(entry.uid)) continue;
    usedUids.add(entry.uid);
    diamondSlots.push({ ...entry, source: 'diamond_top5' });
    if (diamondSlots.length >= CHAMPIONS_MAX_FROM_DIAMOND) break;
  }

  const sortedHighRank = sortLeagueEntries(
    highRankEntries.filter((e) => e.rankId === 'immortal' || e.rankId === 'radiant'),
  );

  const rankSlots: ChampionsRosterEntry[] = [];
  for (const entry of sortedHighRank) {
    if (usedUids.has(entry.uid)) continue;
    usedUids.add(entry.uid);
    rankSlots.push({ ...entry, source: 'immortal_radiant_top5' });
    if (rankSlots.length >= CHAMPIONS_MAX_FROM_HIGH_RANK) break;
  }

  const combined = [...diamondSlots, ...rankSlots].sort((a, b) => {
    if (b.weeklyXp !== a.weeklyXp) return b.weeklyXp - a.weeklyXp;
    return a.displayName.localeCompare(b.displayName, 'tr');
  });

  return { diamondSlots, rankSlots, combined };
}

/** Returns the previous ISO UTC week identifier (used to verify last week's Champions League winner). */
export function getPreviousWeekId(date: Date = new Date()): string {
  const prev = new Date(date.getTime() - 7 * 86_400_000);
  return getCurrentWeekId(prev);
}
