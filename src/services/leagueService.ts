import type { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  getCurrentWeekId,
  isValidLeagueId,
  sortLeagueEntries,
  type LeagueEntry,
  type LeagueId,
} from '../utils/leagues';
import { selectChampionsRoster, type ChampionsRoster } from '../utils/championsLeague';
import type { RankId } from '../utils/ranks';

const MAX_DISPLAY_NAME = 80;
const MAX_WEEKLY_XP = 100_000;
const VALID_RANK_IDS: RankId[] = [
  'iron',
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'ascendant',
  'immortal',
  'radiant',
];

function sanitizeRankId(value: unknown): RankId {
  return typeof value === 'string' && VALID_RANK_IDS.includes(value as RankId)
    ? (value as RankId)
    : 'iron';
}

function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? '').trim().slice(0, MAX_DISPLAY_NAME);
  return cleaned.length > 0 ? cleaned : 'KodLingo Öğrencisi';
}

function clampWeeklyXp(xp: number): number {
  if (!Number.isFinite(xp)) return 0;
  return Math.min(MAX_WEEKLY_XP, Math.max(0, Math.floor(xp)));
}

function parseEntry(data: Record<string, unknown>): LeagueEntry | null {
  if (typeof data.uid !== 'string' || !isValidLeagueId(data.leagueId)) return null;
  return {
    uid: data.uid,
    displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : null),
    leagueId: data.leagueId,
    rankId: sanitizeRankId(data.rankId),
    weeklyXp: clampWeeklyXp(Number(data.weeklyXp ?? 0)),
  };
}

export async function loadLeagueEntries(
  leagueId: LeagueId,
  weekId: string = getCurrentWeekId(),
): Promise<LeagueEntry[]> {
  const path = `leagues/${weekId}/entries`;
  try {
    const q = query(
      collection(db, 'leagues', weekId, 'entries'),
      where('leagueId', '==', leagueId),
      limit(50),
    );
    const snap = await getDocs(q);
    const entries: LeagueEntry[] = [];
    for (const d of snap.docs) {
      const parsed = parseEntry(d.data() as Record<string, unknown>);
      if (parsed) entries.push(parsed);
    }
    return sortLeagueEntries(entries);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadChampionsLeagueRoster(
  weekId: string = getCurrentWeekId(),
): Promise<ChampionsRoster> {
  const path = `leagues/${weekId}/entries`;
  try {
    const diamondQ = query(
      collection(db, 'leagues', weekId, 'entries'),
      where('leagueId', '==', 'diamond'),
      limit(50),
    );
    const highRankQ = query(
      collection(db, 'leagues', weekId, 'entries'),
      where('rankId', 'in', ['immortal', 'radiant']),
      limit(50),
    );
    const [diamondSnap, highRankSnap] = await Promise.all([
      getDocs(diamondQ),
      getDocs(highRankQ),
    ]);

    const diamondEntries: LeagueEntry[] = [];
    for (const d of diamondSnap.docs) {
      const parsed = parseEntry(d.data() as Record<string, unknown>);
      if (parsed) diamondEntries.push(parsed);
    }

    const highRankEntries: LeagueEntry[] = [];
    for (const d of highRankSnap.docs) {
      const parsed = parseEntry(d.data() as Record<string, unknown>);
      if (parsed) highRankEntries.push(parsed);
    }

    return selectChampionsRoster(diamondEntries, highRankEntries);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function upsertLeagueEntry(
  user: User,
  leagueId: LeagueId,
  rankId: RankId,
  weeklyXp: number,
  weekId: string = getCurrentWeekId(),
): Promise<void> {
  const path = `leagues/${weekId}/entries/${user.uid}`;
  try {
    await setDoc(doc(db, 'leagues', weekId, 'entries', user.uid), {
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName),
      leagueId,
      rankId: sanitizeRankId(rankId),
      weeklyXp: clampWeeklyXp(weeklyXp),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}
