import { CURRICULUM_UNITS, getLessonsForCourse } from '../data/curriculum';
import type { CourseId, LessonUnit, ProgressState } from '../types/curriculum';
import type { CarSpec } from './cityWorld';

export const CITY_GAME_STORAGE_KEY = 'kodlingo_city_game_v1';

export interface CityGameSave {
  cash: number;
  bestCash: number;
  missionsSolved: number;
  bestCombo: number;
  unlockedCars: CarSpec['id'][];
  selectedCar: CarSpec['id'];
  preferredCourseId: CourseId | 'auto';
}

export function createDefaultCitySave(): CityGameSave {
  return {
    cash: 0,
    bestCash: 0,
    missionsSolved: 0,
    bestCombo: 0,
    unlockedCars: ['sedan'],
    selectedCar: 'sedan',
    preferredCourseId: 'auto',
  };
}

export function loadCitySave(): CityGameSave {
  if (typeof window === 'undefined') return createDefaultCitySave();
  try {
    const raw = window.localStorage.getItem(CITY_GAME_STORAGE_KEY);
    if (!raw) return createDefaultCitySave();
    const parsed = JSON.parse(raw) as Partial<CityGameSave>;
    const validCars = new Set<CarSpec['id']>(['sedan', 'coupe', 'supercar']);
    const unlockedCars = Array.isArray(parsed.unlockedCars)
      ? Array.from(
          new Set<CarSpec['id']>([
            'sedan',
            ...parsed.unlockedCars.filter((c): c is CarSpec['id'] => validCars.has(c)),
          ]),
        )
      : ['sedan' as CarSpec['id']];
    const selectedCar: CarSpec['id'] =
      parsed.selectedCar && unlockedCars.includes(parsed.selectedCar)
        ? parsed.selectedCar
        : 'sedan';
    const cash = typeof parsed.cash === 'number' && parsed.cash >= 0 ? Math.floor(parsed.cash) : 0;
    const bestCash =
      typeof parsed.bestCash === 'number' && parsed.bestCash >= cash
        ? Math.floor(parsed.bestCash)
        : cash;
    return {
      cash,
      bestCash,
      missionsSolved:
        typeof parsed.missionsSolved === 'number' && parsed.missionsSolved >= 0
          ? Math.floor(parsed.missionsSolved)
          : 0,
      bestCombo:
        typeof parsed.bestCombo === 'number' && parsed.bestCombo >= 0
          ? Math.floor(parsed.bestCombo)
          : 0,
      unlockedCars,
      selectedCar,
      preferredCourseId:
        typeof parsed.preferredCourseId === 'string' ? (parsed.preferredCourseId as CourseId | 'auto') : 'auto',
    };
  } catch {
    return createDefaultCitySave();
  }
}

export function saveCitySave(save: CityGameSave): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(CITY_GAME_STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Ignore storage quota issues
  }
}

/**
 * Determine which course(s) the user is actively learning from their KodLingo progress.
 * Returns prioritized course IDs based on completed lessons and last visited course.
 */
export function getLearnedCourseIds(progress: ProgressState): CourseId[] {
  const counts = new Map<CourseId, number>();
  const completedSet = new Set(progress.completedIds);

  for (const unit of CURRICULUM_UNITS) {
    if (completedSet.has(unit.id)) {
      counts.set(unit.courseId, (counts.get(unit.courseId) ?? 0) + 1);
    }
  }

  const ranked = Array.from(counts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([courseId]) => courseId);

  if (progress.lastCourseId && !ranked.includes(progress.lastCourseId)) {
    ranked.push(progress.lastCourseId);
  }

  if (ranked.length === 0) {
    ranked.push('python');
  }

  return ranked;
}

/**
 * Pick a fair, engaging coding mission from the exact language the player is learning.
 * Prefers early/completed lessons plus a few upcoming lessons so questions match their level.
 */
export function pickMissionUnit(
  progress: ProgressState,
  preferredCourseId: CourseId | 'auto',
  recentlyUsedIds: string[],
): LessonUnit {
  const learnedCourses = getLearnedCourseIds(progress);
  const completedSet = new Set(progress.completedIds);
  const completedCourses = learnedCourses.filter((cid) =>
    getLessonsForCourse(cid).some((u) => completedSet.has(u.id)),
  );
  const autoPool = completedCourses.length > 0 ? completedCourses : learnedCourses;
  const chosenCourseId: CourseId =
    preferredCourseId === 'auto'
      ? autoPool[Math.floor(Math.random() * Math.min(autoPool.length, 2))] ?? 'python'
      : preferredCourseId;

  const courseUnits = getLessonsForCourse(chosenCourseId);

  const completedInCourse = courseUnits.filter((u) => completedSet.has(u.id));
  const nextUpcoming = courseUnits.filter((u) => !completedSet.has(u.id)).slice(0, 6);

  // Build candidate pool: completed lessons (review) + a few next lessons (fresh challenge)
  let pool: LessonUnit[] = [...completedInCourse, ...nextUpcoming];
  if (pool.length === 0) {
    pool = courseUnits.slice(0, 8);
  }

  // Keep HTML/CSS out only? No, checkUnitCode supports HTML/CSS too!
  const recentSet = new Set(recentlyUsedIds);
  const freshPool = pool.filter((u) => !recentSet.has(u.id));
  const finalPool = freshPool.length > 0 ? freshPool : pool;

  return finalPool[Math.floor(Math.random() * finalPool.length)] ?? courseUnits[0];
}

export function computeMissionReward(baseCash: number, baseXp: number, combo: number): {
  cash: number;
  xp: number;
  multiplier: number;
} {
  const multiplier = Math.min(3, 1 + Math.floor(combo / 2) * 0.5);
  return {
    cash: Math.round(baseCash * multiplier),
    xp: Math.round(baseXp * multiplier),
    multiplier,
  };
}
