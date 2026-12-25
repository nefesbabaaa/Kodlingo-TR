import type { CourseId, ProgressState } from '../types/curriculum';
import type { DailyLogState } from './dailyQuests';
import type { GameLabState } from './gameSandbox';
import type { SkinState } from './skins';

export interface DevSessionSnapshot {
  progress: ProgressState;
  skin: SkinState;
  dailyLog: DailyLogState;
  gameLab: GameLabState;
  lessonNotes: Record<string, string>;
  claimedAchievementIds: string[];
  activeCourseId: CourseId;
  activeLessonId: string;
}

function deepClone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

/**
 * Captures an isolated deep copy of all mutable user state right before
 * entering Developer Mode so exiting can revert every change cleanly.
 */
export function createDevSnapshot(state: DevSessionSnapshot): DevSessionSnapshot {
  return deepClone(state);
}

/**
 * Returns a fresh deep copy from a previously captured snapshot so
 * subsequent normal usage never mutates the archived reference.
 */
export function restoreDevSnapshot(snapshot: DevSessionSnapshot): DevSessionSnapshot {
  return deepClone(snapshot);
}
