import { COURSES, getLessonsForCourse } from '../data/curriculum';
import type { LessonUnit, ProgressState } from '../types/curriculum';
import type { DailyLogState } from './dailyQuests';
import { getLeagueForXp, LEAGUE_TIERS } from './leagues';
import { getRankInfo } from './ranks';
import type { SkinState } from './skins';

export const ACHIEVEMENTS_CLAIMED_KEY = 'kodlingo_achievements_claimed_v1';

export type AchievementCategory = 'ders' | 'seri' | 'xp' | 'rank' | 'kurs' | 'ozel';

export interface AchievementCategoryMeta {
  id: AchievementCategory | 'all';
  label: string;
}

export const ACHIEVEMENT_CATEGORIES: AchievementCategoryMeta[] = [
  { id: 'all', label: 'Tümü' },
  { id: 'ders', label: 'Dersler' },
  { id: 'seri', label: 'Seri' },
  { id: 'xp', label: 'XP' },
  { id: 'rank', label: 'Rank & Lig' },
  { id: 'kurs', label: 'Kurslar' },
  { id: 'ozel', label: 'Özel' },
];

export interface AchievementDef {
  id: string;
  title: string;
  description: string;
  category: AchievementCategory;
  target: number;
  current: number;
  rewardXp: number;
  unlocked: boolean;
  claimed: boolean;
  progressRatio: number;
  accentHex: string;
}

export interface AchievementSummary {
  items: AchievementDef[];
  unlockedCount: number;
  unclaimedCount: number;
  totalCount: number;
}

export interface AchievementContext {
  notesCount?: number;
  dailyLog?: DailyLogState;
  claimedIds?: string[];
  now?: Date;
}

export function loadClaimedAchievementIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(ACHIEVEMENTS_CLAIMED_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(new Set(parsed.filter((x): x is string => typeof x === 'string')));
  } catch {
    return [];
  }
}

export function saveClaimedAchievementIds(ids: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(ACHIEVEMENTS_CLAIMED_KEY, JSON.stringify(Array.from(new Set(ids))));
  } catch {
    // Ignore storage quota errors
  }
}

function getActiveDaysInLast7(dailyLog?: DailyLogState, now: Date = new Date()): number {
  if (!dailyLog) return 0;
  let count = 0;
  for (let offset = 0; offset < 7; offset += 1) {
    const d = new Date(now.getTime());
    d.setDate(d.getDate() - offset);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
      d.getDate(),
    ).padStart(2, '0')}`;
    const entry = dailyLog.days[key];
    if (entry && (entry.lessons > 0 || entry.xp > 0)) {
      count += 1;
    }
  }
  return count;
}

function getBestDailyLessons(dailyLog?: DailyLogState): number {
  if (!dailyLog) return 0;
  let best = 0;
  for (const entry of Object.values(dailyLog.days)) {
    if (entry.lessons > best) best = entry.lessons;
  }
  return best;
}

function getTotalClaimedDailyQuests(dailyLog?: DailyLogState): number {
  if (!dailyLog) return 0;
  let total = 0;
  for (const entry of Object.values(dailyLog.days)) {
    total += entry.claimedQuestIds.length;
  }
  return total;
}

export function evaluateAchievements(
  progress: ProgressState,
  skin: SkinState,
  units: LessonUnit[],
  context: AchievementContext = {},
): AchievementSummary {
  const completedSet = new Set(progress.completedIds);
  const completedCount = completedSet.size;
  const totalLessons = Math.max(1, units.length);
  const bestStreak = Math.max(progress.bestStreak, progress.streak);
  const notesCount = Math.max(0, Math.floor(context.notesCount ?? 0));
  const claimedSet = new Set(context.claimedIds ?? []);
  const activeDays7 = getActiveDaysInLast7(context.dailyLog, context.now);
  const bestDailyLessons = getBestDailyLessons(context.dailyLog);
  const totalClaimedQuests = getTotalClaimedDailyQuests(context.dailyLog);
  const weeklyXp = Math.max(0, progress.weeklyXp ?? 0);

  const courseStats = COURSES.map((course) => {
    const lessons = getLessonsForCourse(course.id);
    const done = lessons.filter((l) => completedSet.has(l.id)).length;
    return {
      course,
      done,
      total: lessons.length,
      started: done > 0,
      finished: lessons.length > 0 && done >= lessons.length,
    };
  });

  const startedCoursesCount = courseStats.filter((s) => s.started).length;
  const finishedCoursesCount = courseStats.filter((s) => s.finished).length;

  const rankInfo = getRankInfo(progress.xp);
  const leagueInfo = getLeagueForXp(progress.xp);
  const leagueIndex = LEAGUE_TIERS.findIndex((t) => t.id === leagueInfo.tier.id);

  const make = (
    id: string,
    title: string,
    description: string,
    category: AchievementCategory,
    current: number,
    target: number,
    rewardXp: number,
    accentHex: string,
    forceUnlocked?: boolean,
  ): AchievementDef => {
    const safeCurrent = Math.max(0, Math.floor(current));
    const safeTarget = Math.max(1, Math.floor(target));
    const unlocked = forceUnlocked ?? safeCurrent >= safeTarget;
    return {
      id,
      title,
      description,
      category,
      target: safeTarget,
      current: Math.min(safeCurrent, safeTarget),
      rewardXp,
      unlocked,
      claimed: unlocked && claimedSet.has(id),
      progressRatio: unlocked ? 1 : Math.min(1, safeCurrent / safeTarget),
      accentHex,
    };
  };

  const courseBadges: AchievementDef[] = courseStats.map(({ course, done, total, finished }) =>
    make(
      `course_master_${course.id}`,
      `${course.language} Ustası`,
      `${course.language} kursundaki ${total} dersin tamamını bitir.`,
      'kurs',
      done,
      total,
      200,
      course.accentHex,
      finished,
    ),
  );

  const items: AchievementDef[] = [
    // Dersler (9)
    make('first_lesson', 'İlk Adım', 'İlk dersini başarıyla tamamla.', 'ders', completedCount, 1, 25, '#34D399'),
    make('lessons_5', 'Hızlı Başlangıç', 'Toplam 5 ders tamamla.', 'ders', completedCount, 5, 40, '#34D399'),
    make('lessons_10', 'Isınma Turu', 'Toplam 10 ders tamamla.', 'ders', completedCount, 10, 60, '#10B981'),
    make('lessons_25', 'Ritim Yakalandı', 'Toplam 25 ders tamamla.', 'ders', completedCount, 25, 100, '#10B981'),
    make('lessons_50', 'Düzenli Öğrenci', 'Toplam 50 ders tamamla.', 'ders', completedCount, 50, 150, '#059669'),
    make('lessons_100', 'Yüzlük Kulüp', 'Toplam 100 ders tamamla.', 'ders', completedCount, 100, 220, '#059669'),
    make('lessons_250', 'Kod Maratoncusu', 'Toplam 250 ders tamamla.', 'ders', completedCount, 250, 350, '#047857'),
    make('lessons_500', 'Yarım Bin', 'Toplam 500 ders tamamla.', 'ders', completedCount, 500, 450, '#065F46'),
    make('lessons_all', 'Müfredat Fatihi', `${totalLessons} dersin tamamını bitir.`, 'ders', completedCount, totalLessons, 500, '#F59E0B'),

    // Seri (5)
    make('streak_3', 'Üç Günlük Seri', '3 gün üst üste pratik yap.', 'seri', bestStreak, 3, 50, '#F59E0B'),
    make('streak_7', 'Haftalık Disiplin', '7 günlük seri yakala.', 'seri', bestStreak, 7, 100, '#FB923C'),
    make('streak_14', 'İki Haftalık Akış', '14 gün ara vermeden devam et.', 'seri', bestStreak, 14, 180, '#F97316'),
    make('streak_30', 'Alışkanlık Ustası', '30 gün kesintisiz devam et.', 'seri', bestStreak, 30, 300, '#EA580C'),
    make('streak_100', 'Yüz Gün Efsanesi', '100 günlük seri barajını aş.', 'seri', bestStreak, 100, 500, '#FACC15'),

    // XP (5)
    make('xp_500', '500 XP', 'Toplam 500 XP kazan.', 'xp', progress.xp, 500, 40, '#38BDF8'),
    make('xp_1000', '1.000 XP', 'Toplam 1.000 XP sınırını geç.', 'xp', progress.xp, 1000, 75, '#22D3EE'),
    make('xp_5000', '5.000 XP', 'Toplam 5.000 XP biriktir.', 'xp', progress.xp, 5000, 150, '#06B6D4'),
    make('xp_10000', '10.000 XP', 'Toplam 10.000 XP biriktir.', 'xp', progress.xp, 10000, 250, '#2DD4BF'),
    make('xp_25000', '25.000 XP', 'Toplam 25.000 XP barajına ulaş.', 'xp', progress.xp, 25000, 400, '#14B8A6'),

    // Rank & Lig (6)
    make('rank_gold', 'Altın Kademe', 'Altın rankına ulaş (5.600 XP).', 'rank', progress.xp, 5600, 100, '#FBBF24', rankInfo.tierIndex >= 3),
    make('rank_diamond', 'Elmas Kademe', 'Elmas rankına yüksel (14.800 XP).', 'rank', progress.xp, 14800, 180, '#A78BFA', rankInfo.tierIndex >= 5),
    make('rank_immortal', 'Immortal Seviyesi', 'Immortal rankına yüksel (25.000 XP).', 'rank', progress.xp, 25000, 300, '#FB7185', rankInfo.tierIndex >= 7),
    make('rank_radiant', 'Radyant Zirvesi', 'En üst rank olan Radyant’a ulaş.', 'rank', progress.xp, 34000, 500, '#FDE047', rankInfo.isMaxRank),
    make('league_diamond', 'Elmas Ligi', 'Haftalık liglerde Elmas Ligi seviyesine çık.', 'rank', Math.max(0, leagueIndex + 1), LEAGUE_TIERS.length, 250, '#38BDF8', leagueInfo.tier.id === 'diamond'),
    make('champion_winner', 'Şampiyonlar Şampiyonu', 'Şampiyonlar Ligi ödüllerini kazan.', 'rank', skin.championUnlocked ? 1 : 0, 1, 500, '#FBBF24', skin.championUnlocked),

    // Kurslar (12: 3 genel + 9 dil)
    make('polyglot_3', 'Çoklu Dil', '3 farklı kursta en az bir ders çöz.', 'kurs', startedCoursesCount, 3, 60, '#38BDF8'),
    make('polyglot_all', 'Dil Koleksiyoneri', `${COURSES.length} kursun hepsine başla.`, 'kurs', startedCoursesCount, COURSES.length, 150, '#0EA5E9'),
    make('course_3', 'Üçlü Ustalık', '3 ayrı kursu tamamen bitir.', 'kurs', finishedCoursesCount, 3, 350, '#8B5CF6'),
    ...courseBadges,

    // Özel alışkanlık & çalışma başarımları (6)
    make('first_note', 'Not Defteri', 'İlk kişisel ders notunu kaydet.', 'ozel', notesCount, 1, 25, '#34D399'),
    make('notes_5', 'Dikkatli Öğrenci', '5 farklı derste not tut.', 'ozel', notesCount, 5, 75, '#10B981'),
    make('sprint_5', 'Günlük Tempo', 'Bir günde 5 veya daha fazla ders bitir.', 'ozel', bestDailyLessons, 5, 100, '#38BDF8'),
    make('weekly_active_7', 'Tam Hafta', 'Son 7 günün her birinde pratik yap.', 'ozel', activeDays7, 7, 200, '#F59E0B'),
    make('quest_hunter', 'Görev Avcısı', 'Toplam 3 günlük görev ödülü topla.', 'ozel', totalClaimedQuests, 3, 75, '#A78BFA'),
    make('weekly_xp_1000', 'Haftalık Zirve', 'Tek haftada 1.000 XP topla.', 'ozel', weeklyXp, 1000, 150, '#FB7185'),
  ];

  const unlockedCount = items.filter((item) => item.unlocked).length;
  const unclaimedCount = items.filter((item) => item.unlocked && !item.claimed).length;

  return {
    items,
    unlockedCount,
    unclaimedCount,
    totalCount: items.length,
  };
}
