import type { CourseId, LessonUnit, ProgressState } from '../types/curriculum';
import { getCurrentWeekId } from './leagues';
import { isValidCourseId } from './progress';
import { createDefaultSkin, isHatId, isOutfitId, isThemeId, type SkinState } from './skins';
import { getCountryJersey } from '../data/countryJerseys';
import type { DailyLogState } from './dailyQuests';

export const NOTES_STORAGE_KEY = 'kodlingo_notes_v1';
const MAX_BACKUP_BYTES = 2 * 1024 * 1024; // 2 MB strict import cap

export interface KodLingoBackupPayload {
  format: 'kodlingo-backup-v1';
  exportedAt: string;
  progress: ProgressState;
  skin: SkinState;
  notes?: Record<string, string>;
  daily?: DailyLogState;
}

export interface ParsedBackupResult {
  progress: ProgressState;
  skin: SkinState;
  notes: Record<string, string>;
  daily: DailyLogState | null;
}

export function loadLessonNotes(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(NOTES_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const clean: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (/^[a-zA-Z0-9_\-]{1,40}$/.test(k) && typeof v === 'string') {
        clean[k] = v.slice(0, 4000);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveLessonNotes(notes: Record<string, string>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(NOTES_STORAGE_KEY, JSON.stringify(notes));
  } catch {
    // Ignore storage quota errors
  }
}

export function createBackupJson(
  progress: ProgressState,
  skin: SkinState,
  notes: Record<string, string> = {},
  daily?: DailyLogState,
): string {
  const payload: KodLingoBackupPayload = {
    format: 'kodlingo-backup-v1',
    exportedAt: new Date().toISOString(),
    progress,
    skin,
    notes,
    daily,
  };
  return JSON.stringify(payload, null, 2);
}

export function triggerBackupDownload(jsonText: string): void {
  if (typeof window === 'undefined') return;
  const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const stamp = new Date().toISOString().slice(0, 10);
  const a = document.createElement('a');
  a.href = url;
  a.download = `kodlingo-yedek-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function parseBackupJson(rawText: string, units: LessonUnit[]): ParsedBackupResult {
  if (typeof rawText !== 'string' || !rawText.trim()) {
    throw new Error('Yedek dosyası boş.');
  }
  if (rawText.length > MAX_BACKUP_BYTES) {
    throw new Error('Yedek dosyası çok büyük (en fazla 2 MB).');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new Error('Geçersiz JSON dosyası.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Yedek dosyası yapısı tanınamadı.');
  }

  const root = parsed as Record<string, unknown>;
  if (root.format !== 'kodlingo-backup-v1') {
    throw new Error('Bu dosya geçerli bir KodLingo yedeği değil.');
  }

  const rawProgress = root.progress;
  if (!rawProgress || typeof rawProgress !== 'object' || Array.isArray(rawProgress)) {
    throw new Error('Yedek içinde ilerleme bilgisi eksik.');
  }

  const rp = rawProgress as Partial<ProgressState>;
  const validUnitIds = new Set(units.map((u) => u.id));
  const completedIds = Array.isArray(rp.completedIds)
    ? Array.from(
        new Set(
          rp.completedIds.filter((id): id is string => typeof id === 'string' && validUnitIds.has(id)),
        ),
      )
    : [];

  const savedCode: Record<string, string> = {};
  if (rp.savedCode && typeof rp.savedCode === 'object' && !Array.isArray(rp.savedCode)) {
    for (const [k, v] of Object.entries(rp.savedCode)) {
      if (validUnitIds.has(k) && typeof v === 'string') {
        savedCode[k] = v.slice(0, 20000);
      }
    }
  }

  const safeXp =
    typeof rp.xp === 'number' && Number.isFinite(rp.xp) && rp.xp >= 0
      ? Math.min(1_000_000, Math.floor(rp.xp))
      : 0;
  const safeStreak =
    typeof rp.streak === 'number' && Number.isFinite(rp.streak) && rp.streak >= 0
      ? Math.min(36500, Math.floor(rp.streak))
      : 0;
  const safeBestStreak =
    typeof rp.bestStreak === 'number' && Number.isFinite(rp.bestStreak) && rp.bestStreak >= 0
      ? Math.max(safeStreak, Math.min(36500, Math.floor(rp.bestStreak)))
      : safeStreak;
  const lastActiveDate =
    typeof rp.lastActiveDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(rp.lastActiveDate)
      ? rp.lastActiveDate
      : null;

  const lastCourseId: CourseId = isValidCourseId(rp.lastCourseId) ? rp.lastCourseId : 'python';
  const lastLessonId =
    typeof rp.lastLessonId === 'string' && validUnitIds.has(rp.lastLessonId)
      ? rp.lastLessonId
      : units[0]?.id ?? 'py-1';

  const currentWeek = getCurrentWeekId();
  const weeklyXp =
    rp.weekId === currentWeek &&
    typeof rp.weeklyXp === 'number' &&
    Number.isFinite(rp.weeklyXp) &&
    rp.weeklyXp >= 0
      ? Math.min(500_000, Math.floor(rp.weeklyXp))
      : 0;

  const progress: ProgressState = {
    xp: safeXp,
    streak: safeStreak,
    bestStreak: safeBestStreak,
    lastActiveDate,
    completedIds,
    savedCode,
    lastCourseId,
    lastLessonId,
    weeklyXp,
    weekId: currentWeek,
  };

  // Validate skin
  const defaultSkin = createDefaultSkin();
  let skin: SkinState = defaultSkin;
  if (root.skin && typeof root.skin === 'object' && !Array.isArray(root.skin)) {
    const rs = root.skin as Partial<SkinState>;
    const championUnlocked = Boolean(rs.championUnlocked);
    const championWins =
      typeof rs.championWins === 'number' && Number.isFinite(rs.championWins) && rs.championWins >= 0
        ? Math.min(999, Math.floor(rs.championWins))
        : 0;
    const hatId = isHatId(rs.hatId) ? rs.hatId : defaultSkin.hatId;
    const outfitId = isOutfitId(rs.outfitId) ? rs.outfitId : defaultSkin.outfitId;
    const themeId = isThemeId(rs.themeId) ? rs.themeId : defaultSkin.themeId;
    const countryCode =
      typeof rs.countryCode === 'string' ? getCountryJersey(rs.countryCode).code : defaultSkin.countryCode;
    const claimedChampionWeeks = Array.isArray(rs.claimedChampionWeeks)
      ? Array.from(
          new Set(
            rs.claimedChampionWeeks.filter((w): w is string => typeof w === 'string' && /^\d{4}-W\d{2}$/.test(w)),
          ),
        )
      : [];

    const championHats = new Set(['champion_crown', 'champion_laurel']);
    const championOutfits = new Set(['champion_robe', 'champion_jersey']);
    const championThemes = new Set(['champion_gold', 'champion_obsidian']);

    skin = {
      hatId: !championUnlocked && championHats.has(hatId) ? 'headphones' : hatId,
      outfitId: !championUnlocked && championOutfits.has(outfitId) ? 'jersey' : outfitId,
      themeId: !championUnlocked && championThemes.has(themeId) ? 'default' : themeId,
      countryCode,
      championUnlocked,
      championWins,
      claimedChampionWeeks,
    };
  }

  // Validate optional lesson notes
  const notes: Record<string, string> = {};
  if (root.notes && typeof root.notes === 'object' && !Array.isArray(root.notes)) {
    for (const [k, v] of Object.entries(root.notes)) {
      if (validUnitIds.has(k) && typeof v === 'string') {
        notes[k] = v.slice(0, 4000);
      }
    }
  }

  // Validate optional daily log
  let daily: DailyLogState | null = null;
  if (root.daily && typeof root.daily === 'object' && !Array.isArray(root.daily)) {
    const rd = root.daily as { days?: Record<string, unknown> };
    if (rd.days && typeof rd.days === 'object' && !Array.isArray(rd.days)) {
      const days: DailyLogState['days'] = {};
      for (const [key, entry] of Object.entries(rd.days)) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key) || !entry || typeof entry !== 'object') continue;
        const e = entry as Record<string, unknown>;
        days[key] = {
          lessons:
            typeof e.lessons === 'number' && Number.isFinite(e.lessons) && e.lessons >= 0
              ? Math.min(2000, Math.floor(e.lessons))
              : 0,
          xp:
            typeof e.xp === 'number' && Number.isFinite(e.xp) && e.xp >= 0
              ? Math.min(1000000, Math.floor(e.xp))
              : 0,
          courses: Array.isArray(e.courses)
            ? Array.from(new Set(e.courses.filter((c): c is CourseId => isValidCourseId(c))))
            : [],
          claimedQuestIds: Array.isArray(e.claimedQuestIds)
            ? Array.from(new Set(e.claimedQuestIds.filter((q): q is string => typeof q === 'string')))
            : [],
        };
      }
      daily = { days };
    }
  }

  return { progress, skin, notes, daily };
}
