import type { CourseId, LessonUnit, ProgressState } from '../types/curriculum';
import { getCurrentWeekId } from './leagues';

export const STORAGE_KEY = 'kodlingo_progress_v1';

const VALID_COURSE_IDS: CourseId[] = [
  'python',
  'javascript',
  'typescript',
  'htmlcss',
  'lua',
  'luau',
  'csharp',
  'gdscript',
  'cpp',
];

export function isValidCourseId(value: unknown): value is CourseId {
  return typeof value === 'string' && VALID_COURSE_IDS.includes(value as CourseId);
}

export function createInitialProgress(): ProgressState {
  return {
    xp: 0,
    streak: 0,
    bestStreak: 0,
    lastActiveDate: null,
    completedIds: [],
    savedCode: {},
    lastCourseId: 'python',
    lastLessonId: 'py-1',
    weeklyXp: 0,
    weekId: getCurrentWeekId(),
  };
}

export function getTodayKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getYesterdayKey(date: Date = new Date()): string {
  const copy = new Date(date.getTime());
  copy.setDate(copy.getDate() - 1);
  return getTodayKey(copy);
}

export function computeNextStreak(
  current: ProgressState,
  now: Date = new Date(),
): { streak: number; bestStreak: number; lastActiveDate: string } {
  const today = getTodayKey(now);
  const yesterday = getYesterdayKey(now);

  let nextStreak = current.streak;
  if (current.lastActiveDate === today) {
    nextStreak = Math.max(1, current.streak);
  } else if (current.lastActiveDate === yesterday) {
    nextStreak = current.streak + 1;
  } else {
    nextStreak = 1;
  }

  return {
    streak: nextStreak,
    bestStreak: Math.max(current.bestStreak, nextStreak),
    lastActiveDate: today,
  };
}

export function markUnitCompleted(
  current: ProgressState,
  unit: LessonUnit,
  now: Date = new Date(),
): { state: ProgressState; xpGained: number; newlyCompleted: boolean } {
  const alreadyDone = current.completedIds.includes(unit.id);
  const streakInfo = computeNextStreak(current, now);

  if (alreadyDone) {
    return {
      state: {
        ...current,
        ...streakInfo,
      },
      xpGained: 0,
      newlyCompleted: false,
    };
  }

  const currentWeek = getCurrentWeekId(now);
  const currentWeeklyXp = current.weekId === currentWeek ? current.weeklyXp ?? 0 : 0;

  return {
    state: {
      ...current,
      xp: current.xp + unit.xp,
      ...streakInfo,
      completedIds: [...current.completedIds, unit.id],
      weeklyXp: currentWeeklyXp + unit.xp,
      weekId: currentWeek,
    },
    xpGained: unit.xp,
    newlyCompleted: true,
  };
}

export function awardCityBonusXp(
  current: ProgressState,
  amount: number,
  now: Date = new Date(),
): ProgressState {
  const safeAmount = Math.max(0, Math.floor(amount));
  if (safeAmount === 0) return current;
  const streakInfo = computeNextStreak(current, now);
  const currentWeek = getCurrentWeekId(now);
  const currentWeeklyXp = current.weekId === currentWeek ? current.weeklyXp ?? 0 : 0;
  return {
    ...current,
    xp: current.xp + safeAmount,
    ...streakInfo,
    weeklyXp: currentWeeklyXp + safeAmount,
    weekId: currentWeek,
  };
}

export function loadProgress(): ProgressState {
  if (typeof window === 'undefined') return createInitialProgress();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialProgress();
    const parsed = JSON.parse(raw) as Partial<ProgressState>;
    return {
      xp: typeof parsed.xp === 'number' && parsed.xp >= 0 ? parsed.xp : 0,
      streak: typeof parsed.streak === 'number' && parsed.streak >= 0 ? parsed.streak : 0,
      bestStreak: typeof parsed.bestStreak === 'number' && parsed.bestStreak >= 0 ? parsed.bestStreak : 0,
      lastActiveDate: typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : null,
      completedIds: Array.isArray(parsed.completedIds)
        ? Array.from(new Set(parsed.completedIds.filter((x): x is string => typeof x === 'string')))
        : [],
      savedCode:
        parsed.savedCode && typeof parsed.savedCode === 'object' ? parsed.savedCode : {},
      lastCourseId: isValidCourseId(parsed.lastCourseId) ? parsed.lastCourseId : 'python',
      lastLessonId:
        typeof parsed.lastLessonId === 'string' && /^[a-zA-Z0-9_\-]+$/.test(parsed.lastLessonId)
          ? parsed.lastLessonId
          : 'py-1',
      weeklyXp:
        parsed.weekId === getCurrentWeekId() &&
        typeof parsed.weeklyXp === 'number' &&
        parsed.weeklyXp >= 0
          ? parsed.weeklyXp
          : 0,
      weekId: getCurrentWeekId(),
    };
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(state: ProgressState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors in restricted browsing modes
  }
}

export function getEffectiveStreak(state: ProgressState, now: Date = new Date()): number {
  if (!state.lastActiveDate) return 0;
  const today = getTodayKey(now);
  const yesterday = getYesterdayKey(now);
  if (state.lastActiveDate === today || state.lastActiveDate === yesterday) {
    return state.streak;
  }
  return 0;
}

export function getNextRecommendedUnit(
  units: LessonUnit[],
  completedIds: string[],
  preferredLessonId?: string,
): LessonUnit {
  if (preferredLessonId) {
    const preferred = units.find((u) => u.id === preferredLessonId);
    if (preferred && !completedIds.includes(preferred.id)) {
      return preferred;
    }
  }
  const firstIncomplete = units.find((u) => !completedIds.includes(u.id));
  return firstIncomplete ?? units[0];
}

export function computeXpFromCompleted(units: LessonUnit[], completedIds: string[]): number {
  const doneSet = new Set(completedIds);
  return units.reduce((sum, u) => (doneSet.has(u.id) ? sum + u.xp : sum), 0);
}

export function mergeProgressStates(
  local: ProgressState,
  remote: ProgressState,
  units: LessonUnit[],
  options?: { preserveHigherXp?: boolean },
): ProgressState {
  const validIds = new Set(units.map((u) => u.id));
  const mergedCompleted = Array.from(
    new Set([...remote.completedIds, ...local.completedIds].filter((id) => validIds.has(id))),
  );

  const computedXp = computeXpFromCompleted(units, mergedCompleted);
  const mergedXp = options?.preserveHigherXp
    ? Math.max(computedXp, local.xp, remote.xp)
    : computedXp;
  const localDate = local.lastActiveDate ?? '';
  const remoteDate = remote.lastActiveDate ?? '';

  let lastActiveDate: string | null = null;
  let streak = 0;
  if (remoteDate >= localDate && remoteDate) {
    lastActiveDate = remoteDate;
    streak = remoteDate === localDate ? Math.max(remote.streak, local.streak) : remote.streak;
  } else if (localDate) {
    lastActiveDate = localDate;
    streak = local.streak;
  }

  const bestStreak = Math.max(remote.bestStreak, local.bestStreak, streak);

  const preferredCourse =
    remote.completedIds.length > 0 || local.completedIds.length === 0
      ? remote.lastCourseId ?? local.lastCourseId ?? 'python'
      : local.lastCourseId ?? remote.lastCourseId ?? 'python';

  const preferredLesson =
    remote.completedIds.length > 0 || local.completedIds.length === 0
      ? remote.lastLessonId ?? local.lastLessonId ?? 'py-1'
      : local.lastLessonId ?? remote.lastLessonId ?? 'py-1';

  const currentWeek = getCurrentWeekId();
  const localWeeklyXp = local.weekId === currentWeek ? Math.max(0, local.weeklyXp ?? 0) : 0;
  const remoteWeeklyXp = remote.weekId === currentWeek ? Math.max(0, remote.weeklyXp ?? 0) : 0;

  return {
    xp: mergedXp,
    streak,
    bestStreak,
    lastActiveDate,
    completedIds: mergedCompleted,
    savedCode: {
      ...local.savedCode,
      ...remote.savedCode,
    },
    lastCourseId: isValidCourseId(preferredCourse) ? preferredCourse : 'python',
    lastLessonId: validIds.has(preferredLesson) ? preferredLesson : units[0]?.id ?? 'py-1',
    weeklyXp: Math.max(localWeeklyXp, remoteWeeklyXp),
    weekId: currentWeek,
  };
}
