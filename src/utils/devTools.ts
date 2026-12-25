import { LEAGUE_TIERS, getLeagueForXp, type LeagueId } from './leagues';
import { RANK_TIERS, getRankInfo, type RankId } from './ranks';

export const DAY_MS = 24 * 60 * 60 * 1000;
export const MAX_TOTAL_XP = 1_000_000;
export const MAX_WEEKLY_XP = 100_000;

export function clampTotalXp(xp: number): number {
  if (!Number.isFinite(xp)) return 0;
  return Math.min(MAX_TOTAL_XP, Math.max(0, Math.floor(xp)));
}

export function clampWeeklyXp(xp: number): number {
  if (!Number.isFinite(xp)) return 0;
  return Math.min(MAX_WEEKLY_XP, Math.max(0, Math.floor(xp)));
}

/** Returns current Date shifted by developer time offset (used for league timer simulation). */
export function getEffectiveNow(timeOffsetMs: number = 0, baseDate: Date = new Date()): Date {
  const safeOffset = Number.isFinite(timeOffsetMs) ? Math.floor(timeOffsetMs) : 0;
  return new Date(baseDate.getTime() + safeOffset);
}

/** Returns exact offset from real `now` so the league countdown hits 0g 0s 0dk. */
export function getOffsetToEndCurrentWeek(baseDate: Date = new Date()): number {
  const dayOfWeek = baseDate.getUTCDay() || 7; // Mon=1 .. Sun=7
  const daysUntilNextMonday = 8 - dayOfWeek;
  const nextMonday = new Date(
    Date.UTC(
      baseDate.getUTCFullYear(),
      baseDate.getUTCMonth(),
      baseDate.getUTCDate() + daysUntilNextMonday,
      0,
      0,
      0,
      0,
    ),
  );
  // 30 seconds before Monday 00:00 UTC displays as "0g 0s 0dk"
  return Math.max(0, nextMonday.getTime() - baseDate.getTime() - 30_000);
}

/** Returns XP required to reach the very next Valorant rank sub-tier or tier. */
export function getNextRankTargetXp(currentXp: number): number {
  const info = getRankInfo(currentXp);
  if (info.isMaxRank) return clampTotalXp(currentXp);
  return clampTotalXp(info.xp + Math.max(1, info.xpRemaining));
}

/** Returns base XP for a chosen Valorant rank tier. */
export function getXpForRankTier(rankId: RankId): number {
  const tier = RANK_TIERS.find((t) => t.id === rankId);
  return tier ? tier.minXp : 0;
}

/** Returns XP required to advance to the next weekly league tier. */
export function getNextLeagueTargetXp(currentXp: number): number {
  const { index } = getLeagueForXp(currentXp);
  const nextIdx = Math.min(LEAGUE_TIERS.length - 1, index + 1);
  return LEAGUE_TIERS[nextIdx].minTotalXp;
}

/** Returns XP required to drop to the previous weekly league tier. */
export function getPrevLeagueTargetXp(currentXp: number): number {
  const { index } = getLeagueForXp(currentXp);
  const prevIdx = Math.max(0, index - 1);
  return LEAGUE_TIERS[prevIdx].minTotalXp;
}

/** Returns minimum total XP for a specific league tier. */
export function getXpForLeagueTier(leagueId: LeagueId): number {
  const tier = LEAGUE_TIERS.find((t) => t.id === leagueId);
  return tier ? tier.minTotalXp : 0;
}
