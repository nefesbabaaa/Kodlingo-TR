import type { User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { CourseId, ProgressState } from '../types/curriculum';
import { isValidCourseId } from '../utils/progress';

const MAX_DISPLAY_NAME = 80;
const MAX_XP = 1_000_000;
const MAX_STREAK = 36_500;
const MAX_COMPLETED_IDS = 810;
const MAX_CODE_LENGTH = 20_000;
const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;
const DATE_PATTERN = /^(\d{4}-\d{2}-\d{2})?$/;

function clampInt(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, Math.floor(value)));
}

function sanitizeDisplayName(name: string | null | undefined): string {
  return (name ?? '').trim().slice(0, MAX_DISPLAY_NAME);
}

function sanitizeDate(date: string | null | undefined): string {
  const value = typeof date === 'string' ? date : '';
  return DATE_PATTERN.test(value) ? value : '';
}

function sanitizeCourseId(courseId: CourseId | undefined): CourseId {
  return isValidCourseId(courseId) ? courseId : 'python';
}

function sanitizeLessonId(lessonId: string | undefined): string {
  if (typeof lessonId === 'string' && lessonId.length <= 40 && ID_PATTERN.test(lessonId)) {
    return lessonId;
  }
  return 'py-1';
}

function sanitizeCompletedIds(ids: string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (typeof id === 'string' && id.length >= 1 && id.length <= 40 && ID_PATTERN.test(id) && !seen.has(id)) {
      seen.add(id);
      unique.push(id);
      if (unique.length >= MAX_COMPLETED_IDS) break;
    }
  }
  return unique;
}

export async function loadCloudProgress(uid: string): Promise<ProgressState | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;

    const data = snap.data();
    const streak = clampInt(Number(data.streak ?? 0), 0, MAX_STREAK);
    const bestStreak = Math.max(streak, clampInt(Number(data.bestStreak ?? 0), 0, MAX_STREAK));
    const rawCompleted = Array.isArray(data.completedIds) ? data.completedIds : [];

    return {
      xp: clampInt(Number(data.xp ?? 0), 0, MAX_XP),
      streak,
      bestStreak,
      lastActiveDate:
        typeof data.lastActiveDate === 'string' && data.lastActiveDate.length > 0
          ? data.lastActiveDate
          : null,
      completedIds: sanitizeCompletedIds(rawCompleted),
      savedCode: {},
      lastCourseId: sanitizeCourseId(data.lastCourseId),
      lastLessonId: sanitizeLessonId(data.lastLessonId),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudProgress(
  user: User,
  state: ProgressState,
  existsInCloud: boolean,
): Promise<void> {
  const uid = user.uid;
  const path = `users/${uid}`;
  const streak = clampInt(state.streak, 0, MAX_STREAK);
  const bestStreak = Math.max(streak, clampInt(state.bestStreak, 0, MAX_STREAK));

  const sharedFields = {
    displayName: sanitizeDisplayName(user.displayName),
    xp: clampInt(state.xp, 0, MAX_XP),
    streak,
    bestStreak,
    lastActiveDate: sanitizeDate(state.lastActiveDate),
    lastCourseId: sanitizeCourseId(state.lastCourseId),
    lastLessonId: sanitizeLessonId(state.lastLessonId),
    completedIds: sanitizeCompletedIds(state.completedIds),
    updatedAt: serverTimestamp(),
  };

  if (!existsInCloud) {
    try {
      await setDoc(doc(db, 'users', uid), {
        uid,
        ...sharedFields,
        createdAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    }
    return;
  }

  try {
    await updateDoc(doc(db, 'users', uid), sharedFields);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadCloudDraft(uid: string, lessonId: string): Promise<string | null> {
  const safeLessonId = sanitizeLessonId(lessonId);
  const path = `users/${uid}/drafts/${safeLessonId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'drafts', safeLessonId));
    if (!snap.exists()) return null;
    const data = snap.data();
    return typeof data.code === 'string' ? data.code : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveCloudDraft(
  uid: string,
  lessonId: string,
  code: string,
  draftExists: boolean,
): Promise<void> {
  const safeLessonId = sanitizeLessonId(lessonId);
  const safeCode = code.slice(0, MAX_CODE_LENGTH);
  const path = `users/${uid}/drafts/${safeLessonId}`;

  if (draftExists) {
    try {
      await updateDoc(doc(db, 'users', uid, 'drafts', safeLessonId), {
        code: safeCode,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
    return;
  }

  try {
    await setDoc(doc(db, 'users', uid, 'drafts', safeLessonId), {
      uid,
      lessonId: safeLessonId,
      code: safeCode,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteAllCloudDrafts(uid: string): Promise<void> {
  const path = `users/${uid}/drafts`;
  try {
    const q = query(collection(db, 'users', uid, 'drafts'), where('uid', '==', uid), limit(100));
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
