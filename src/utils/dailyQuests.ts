import type { CourseId } from '../types/curriculum';
import { getTodayKey } from './progress';

export const DAILY_STORAGE_KEY = 'kodlingo_daily_v1';

export interface DailyEntry {
  lessons: number;
  xp: number;
  courses: CourseId[];
  claimedQuestIds: string[];
}

export interface DailyLogState {
  days: Record<string, DailyEntry>;
}

export interface DailyQuestItem {
  id: string;
  title: string;
  description: string;
  current: number;
  target: number;
  rewardXp: number;
  completed: boolean;
  claimed: boolean;
  progressRatio: number;
}

export interface WeeklyActivityPoint {
  dateKey: string;
  label: string;
  lessons: number;
  xp: number;
  isToday: boolean;
}

const SHORT_TR_DAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];
const MAX_STORED_DAYS = 45;

export function createEmptyDailyEntry(): DailyEntry {
  return {
    lessons: 0,
    xp: 0,
    courses: [],
    claimedQuestIds: [],
  };
}

export function createInitialDailyLog(): DailyLogState {
  return { days: {} };
}

function sanitizeDailyEntry(raw: unknown): DailyEntry {
  if (!raw || typeof raw !== 'object') return createEmptyDailyEntry();
  const obj = raw as Partial<DailyEntry>;
  const lessons =
    typeof obj.lessons === 'number' && Number.isFinite(obj.lessons) && obj.lessons >= 0
      ? Math.min(2000, Math.floor(obj.lessons))
      : 0;
  const xp =
    typeof obj.xp === 'number' && Number.isFinite(obj.xp) && obj.xp >= 0
      ? Math.min(1000000, Math.floor(obj.xp))
      : 0;
  const courses = Array.isArray(obj.courses)
    ? Array.from(new Set(obj.courses.filter((c): c is CourseId => typeof c === 'string')))
    : [];
  const claimedQuestIds = Array.isArray(obj.claimedQuestIds)
    ? Array.from(new Set(obj.claimedQuestIds.filter((q): q is string => typeof q === 'string')))
    : [];
  return { lessons, xp, courses, claimedQuestIds };
}

function pruneOldDays(days: Record<string, DailyEntry>): Record<string, DailyEntry> {
  const keys = Object.keys(days).sort();
  if (keys.length <= MAX_STORED_DAYS) return days;
  const keep = keys.slice(keys.length - MAX_STORED_DAYS);
  const next: Record<string, DailyEntry> = {};
  for (const k of keep) {
    next[k] = days[k];
  }
  return next;
}

export function loadDailyLog(): DailyLogState {
  if (typeof window === 'undefined') return createInitialDailyLog();
  try {
    const raw = window.localStorage.getItem(DAILY_STORAGE_KEY);
    if (!raw) return createInitialDailyLog();
    const parsed = JSON.parse(raw) as Partial<DailyLogState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.days || typeof parsed.days !== 'object') {
      return createInitialDailyLog();
    }
    const cleanDays: Record<string, DailyEntry> = {};
    for (const [key, val] of Object.entries(parsed.days)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(key)) {
        cleanDays[key] = sanitizeDailyEntry(val);
      }
    }
    return { days: pruneOldDays(cleanDays) };
  } catch {
    return createInitialDailyLog();
  }
}

export function saveDailyLog(state: DailyLogState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      DAILY_STORAGE_KEY,
      JSON.stringify({ days: pruneOldDays(state.days) }),
    );
  } catch {
    // Ignore storage quota errors
  }
}

export function recordDailyLessonCompletion(
  state: DailyLogState,
  courseId: CourseId,
  xpGained: number,
  now: Date = new Date(),
): DailyLogState {
  const key = getTodayKey(now);
  const current = state.days[key] ?? createEmptyDailyEntry();
  const nextCourses = current.courses.includes(courseId)
    ? current.courses
    : [...current.courses, courseId];
  return {
    days: pruneOldDays({
      ...state.days,
      [key]: {
        ...current,
        lessons: current.lessons + 1,
        xp: current.xp + Math.max(0, Math.floor(xpGained)),
        courses: nextCourses,
      },
    }),
  };
}

export function recordDailyXpGain(
  state: DailyLogState,
  xpGained: number,
  now: Date = new Date(),
): DailyLogState {
  const safeXp = Math.max(0, Math.floor(xpGained));
  if (safeXp === 0) return state;
  const key = getTodayKey(now);
  const current = state.days[key] ?? createEmptyDailyEntry();
  return {
    days: pruneOldDays({
      ...state.days,
      [key]: {
        ...current,
        xp: current.xp + safeXp,
      },
    }),
  };
}

export function getDailyQuests(
  state: DailyLogState,
  now: Date = new Date(),
): DailyQuestItem[] {
  const key = getTodayKey(now);
  const entry = state.days[key] ?? createEmptyDailyEntry();

  const definitions = [
    {
      id: 'q_lesson_1',
      title: 'Günlük Başlangıç',
      description: 'Bugün 1 ders tamamla.',
      current: entry.lessons,
      target: 1,
      rewardXp: 30,
    },
    {
      id: 'q_xp_150',
      title: 'XP Hedefi',
      description: 'Bugün en az 150 XP kazan.',
      current: entry.xp,
      target: 150,
      rewardXp: 50,
    },
    {
      id: 'q_lesson_3',
      title: 'Seri Hızlandırıcı',
      description: 'Bugün 3 ders tamamla.',
      current: entry.lessons,
      target: 3,
      rewardXp: 75,
    },
  ];

  return definitions.map((d) => {
    const completed = d.current >= d.target;
    const claimed = entry.claimedQuestIds.includes(d.id);
    return {
      id: d.id,
      title: d.title,
      description: d.description,
      current: Math.min(d.current, d.target),
      target: d.target,
      rewardXp: d.rewardXp,
      completed,
      claimed,
      progressRatio: Math.min(1, d.current / d.target),
    };
  });
}

export function claimDailyQuest(
  state: DailyLogState,
  questId: string,
  now: Date = new Date(),
): { state: DailyLogState; rewardXp: number; claimed: boolean } {
  const quests = getDailyQuests(state, now);
  const target = quests.find((q) => q.id === questId);
  if (!target || !target.completed || target.claimed) {
    return { state, rewardXp: 0, claimed: false };
  }
  const key = getTodayKey(now);
  const entry = state.days[key] ?? createEmptyDailyEntry();
  return {
    state: {
      days: pruneOldDays({
        ...state.days,
        [key]: {
          ...entry,
          claimedQuestIds: [...entry.claimedQuestIds, questId],
        },
      }),
    },
    rewardXp: target.rewardXp,
    claimed: true,
  };
}

export function completeAllDailyQuestsForToday(
  state: DailyLogState,
  now: Date = new Date(),
): DailyLogState {
  const key = getTodayKey(now);
  const entry = state.days[key] ?? createEmptyDailyEntry();
  return {
    days: pruneOldDays({
      ...state.days,
      [key]: {
        ...entry,
        lessons: Math.max(entry.lessons, 3),
        xp: Math.max(entry.xp, 180),
        courses: entry.courses.length > 0 ? entry.courses : ['python'],
      },
    }),
  };
}

export function resetDailyQuestsForToday(
  state: DailyLogState,
  now: Date = new Date(),
): DailyLogState {
  const key = getTodayKey(now);
  const nextDays = { ...state.days };
  delete nextDays[key];
  return { days: nextDays };
}

export function getWeeklyActivitySeries(
  state: DailyLogState,
  now: Date = new Date(),
): WeeklyActivityPoint[] {
  const points: WeeklyActivityPoint[] = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - offset);
    const key = getTodayKey(d);
    const entry = state.days[key];
    points.push({
      dateKey: key,
      label: SHORT_TR_DAYS[d.getDay()],
      lessons: entry?.lessons ?? 0,
      xp: entry?.xp ?? 0,
      isToday: offset === 0,
    });
  }
  return points;
}

export function seedSampleWeekActivity(
  state: DailyLogState,
  now: Date = new Date(),
): DailyLogState {
  const pattern = [
    { lessons: 2, xp: 95 },
    { lessons: 4, xp: 190 },
    { lessons: 1, xp: 45 },
    { lessons: 5, xp: 245 },
    { lessons: 3, xp: 150 },
    { lessons: 6, xp: 300 },
    { lessons: 3, xp: 165 },
  ];
  const nextDays = { ...state.days };
  for (let i = 0; i < 7; i += 1) {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - (6 - i));
    const key = getTodayKey(d);
    const row = pattern[i];
    nextDays[key] = {
      lessons: row.lessons,
      xp: row.xp,
      courses: ['python', 'javascript'],
      claimedQuestIds: [],
    };
  }
  return { days: pruneOldDays(nextDays) };
}
