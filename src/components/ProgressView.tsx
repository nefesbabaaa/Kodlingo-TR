import { useMemo, useRef, useState, type ChangeEvent } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  CheckCircle2,
  Download,
  Lock,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { COURSES, SECTIONS, getLessonsForCourse } from '../data/curriculum';
import type { CourseId, LessonUnit, ProgressState } from '../types/curriculum';
import {
  ACHIEVEMENT_CATEGORIES,
  evaluateAchievements,
  type AchievementCategory,
} from '../utils/achievements';
import { getWeeklyActivitySeries, type DailyLogState } from '../utils/dailyQuests';
import { TRANSLATIONS, formatLocalizedNumber, type LocaleId } from '../utils/i18n';
import { RANK_TIERS, getRankInfo } from '../utils/ranks';
import type { SkinState } from '../utils/skins';
import { RankBadge } from './RankBadge';

interface ProgressViewProps {
  units: LessonUnit[];
  progress: ProgressState;
  skin: SkinState;
  dailyLog: DailyLogState;
  notesCount: number;
  claimedAchievementIds: string[];
  locale: LocaleId;
  effectiveStreak: number;
  accountEmail: string | null;
  onBackToHub: () => void;
  onOpenCourse: (courseId: CourseId) => void;
  onClaimAchievement: (achievementId: string, rewardXp: number) => void;
  onClaimAllAchievements: (items: { id: string; rewardXp: number }[]) => void;
  onExportBackup: () => void;
  onImportBackup: (rawText: string) => void;
  onResetProgress: () => void;
}

export function ProgressView({
  units,
  progress,
  skin,
  dailyLog,
  notesCount,
  claimedAchievementIds,
  locale,
  effectiveStreak,
  accountEmail,
  onBackToHub,
  onOpenCourse,
  onClaimAchievement,
  onClaimAllAchievements,
  onExportBackup,
  onImportBackup,
  onResetProgress,
}: ProgressViewProps) {
  const t = TRANSLATIONS[locale].progress;
  const [confirmReset, setConfirmReset] = useState(false);
  const [achCategory, setAchCategory] = useState<AchievementCategory | 'all'>('all');
  const [achStatus, setAchStatus] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [backupNotice, setBackupNotice] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalXpPossible = units.reduce((sum, u) => sum + u.xp, 0);
  const completedCount = progress.completedIds.length;
  const rankInfo = getRankInfo(progress.xp);

  const achievementSummary = useMemo(
    () =>
      evaluateAchievements(progress, skin, units, {
        notesCount,
        dailyLog,
        claimedIds: claimedAchievementIds,
      }),
    [progress, skin, units, notesCount, dailyLog, claimedAchievementIds],
  );

  const filteredAchievements = useMemo(
    () =>
      achievementSummary.items.filter((item) => {
        if (achCategory !== 'all' && item.category !== achCategory) return false;
        if (achStatus === 'unlocked' && !item.unlocked) return false;
        if (achStatus === 'locked' && item.unlocked) return false;
        return true;
      }),
    [achievementSummary.items, achCategory, achStatus],
  );

  const unclaimedItems = useMemo(
    () =>
      achievementSummary.items
        .filter((i) => i.unlocked && !i.claimed)
        .map((i) => ({ id: i.id, rewardXp: i.rewardXp })),
    [achievementSummary.items],
  );

  const weeklySeries = useMemo(() => getWeeklyActivitySeries(dailyLog), [dailyLog]);
  const weeklyMaxXp = Math.max(100, ...weeklySeries.map((d) => d.xp));
  const weeklyTotalXp = weeklySeries.reduce((sum, d) => sum + d.xp, 0);
  const weeklyTotalLessons = weeklySeries.reduce((sum, d) => sum + d.lessons, 0);

  const handleFileSelected = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setBackupNotice({ type: 'err', text: 'Dosya çok büyük (en fazla 2 MB).' });
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = typeof reader.result === 'string' ? reader.result : '';
        onImportBackup(text);
        setBackupNotice({ type: 'ok', text: 'Yedek başarıyla geri yüklendi.' });
      } catch (err) {
        setBackupNotice({
          type: 'err',
          text: err instanceof Error ? err.message : 'Yedek okunamadı.',
        });
      }
    };
    reader.onerror = () => {
      setBackupNotice({ type: 'err', text: 'Dosya okuma sırasında bir hata oluştu.' });
    };
    reader.readAsText(file, 'utf-8');
  };

  return (
    <main className="mx-auto w-full max-w-[1000px] px-5 pb-20 pt-8 sm:px-8 sm:pt-10">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--kl-border)] pb-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#F1F5F9]">{t.title}</h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            {accountEmail
              ? `${COURSES.length} · ${units.length} — ${accountEmail}`
              : `${COURSES.length} · ${units.length} · localStorage`}
          </p>
        </div>
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{t.allCourses}</span>
        </button>
      </div>

      {/* Top stats */}
      <div className="mt-7 grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4">
          <p className="text-xs text-[#94A3B8]">{t.totalXp}</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
            {formatLocalizedNumber(progress.xp, locale)}
            <span className="text-xs font-normal text-[#64748B]"> / {formatLocalizedNumber(totalXpPossible, locale)}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4">
          <p className="text-xs text-[#94A3B8]">{t.completedLessons}</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
            {completedCount}
            <span className="text-xs font-normal text-[#64748B]"> / {units.length}</span>
          </p>
        </div>
        <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4">
          <p className="text-xs text-[#94A3B8]">{t.currentStreak}</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-amber-400">
            {effectiveStreak} {TRANSLATIONS[locale].kpi.days}
          </p>
        </div>
        <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4">
          <p className="text-xs text-[#94A3B8]">{t.bestStreak}</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
            {progress.bestStreak} {TRANSLATIONS[locale].kpi.days}
          </p>
        </div>
      </div>

      {/* 7-Day Activity Summary */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#F1F5F9]">
              <BarChart3 className="h-5 w-5 text-[var(--kl-accent-text)]" aria-hidden="true" />
              <span>{t.weeklyTitle}</span>
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {t.weeklySubtitle}
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#CBD5E1]">
            {weeklyTotalLessons} ders · {weeklyTotalXp.toLocaleString('tr-TR')} XP
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
          <div className="grid grid-cols-7 gap-2.5 sm:gap-4 items-end h-36">
            {weeklySeries.map((day) => {
              const heightPct = day.xp > 0 ? Math.max(10, Math.round((day.xp / weeklyMaxXp) * 100)) : 4;
              return (
                <div key={day.dateKey} className="flex h-full flex-col items-center justify-end gap-1.5">
                  <span className="font-mono text-[10px] tabular-nums text-[#94A3B8]">
                    {day.xp > 0 ? day.xp : '—'}
                  </span>
                  <div className="flex w-full max-w-[44px] flex-1 items-end rounded-md bg-[var(--kl-bg)] p-1">
                    <div
                      className="w-full rounded-sm transition-all duration-300"
                      style={{
                        height: `${heightPct}%`,
                        backgroundColor:
                          day.xp > 0
                            ? day.isToday
                              ? 'var(--kl-accent)'
                              : '#38BDF8'
                            : 'var(--kl-surface-alt)',
                      }}
                      title={`${day.dateKey}: ${day.lessons} ders, ${day.xp} XP`}
                    />
                  </div>
                  <span
                    className={`text-[11px] font-medium ${
                      day.isToday ? 'text-[var(--kl-accent-text)] font-semibold' : 'text-[#94A3B8]'
                    }`}
                  >
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Valorant-Inspired Rank Showcase */}
      <section className="mt-10">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Rank Sistemi</h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              XP kazandıkça Demir’den Radyant’a yüksel. Tüm {units.length} derste toplam{' '}
              {totalXpPossible.toLocaleString('tr-TR')} XP bulunur.
            </p>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#CBD5E1] whitespace-nowrap shrink-0">
            {rankInfo.isMaxRank
              ? 'En yüksek ranka ulaşıldı'
              : `Sonraki: ${rankInfo.nextDisplayName} (${rankInfo.xpRemaining} XP kaldı)`}
          </span>
        </div>

        <div className="mt-4 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <RankBadge rankId={rankInfo.tier.id} size="lg" />
              <div>
                <p className="text-xs text-[#94A3B8]">
                  Aktif Rank · {rankInfo.tier.englishName}
                </p>
                <p
                  className="font-display text-2xl font-bold"
                  style={{ color: rankInfo.tier.accentHex }}
                >
                  {rankInfo.displayName}
                </p>
              </div>
            </div>
            <div className="w-full sm:max-w-xs">
              <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                <span className="font-mono tabular-nums">{progress.xp.toLocaleString('tr-TR')} XP</span>
                <span className="font-mono tabular-nums">
                  {rankInfo.isMaxRank
                    ? 'MAX'
                    : `%${Math.round(rankInfo.progressRatio * 100)}`}
                </span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
                <div
                  className="h-full rounded-full transition-transform duration-300 origin-left"
                  style={{
                    backgroundColor: rankInfo.tier.accentHex,
                    transform: `scaleX(${rankInfo.progressRatio})`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {RANK_TIERS.map((tier, idx) => {
              const isCurrent = idx === rankInfo.tierIndex;
              const isUnlocked = idx <= rankInfo.tierIndex;
              return (
                <div
                  key={tier.id}
                  className={`flex items-center gap-3 rounded-lg border px-3 py-2.5 transition-colors ${
                    isCurrent
                      ? 'bg-[var(--kl-surface-alt)]'
                      : isUnlocked
                        ? 'border-[var(--kl-border-hover)] bg-[var(--kl-bg)]'
                        : 'border-[var(--kl-border)] bg-[var(--kl-bg)] opacity-80'
                  }`}
                  style={isCurrent ? { borderColor: `${tier.accentHex}99` } : undefined}
                >
                  <RankBadge rankId={tier.id} size="md" locked={!isUnlocked} />
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-sm font-semibold"
                      style={{ color: isUnlocked ? tier.accentHex : '#64748B' }}
                    >
                      {tier.name}
                    </p>
                    <p className="font-mono text-[11px] tabular-nums text-[#64748B]">
                      {tier.minXp.toLocaleString('tr-TR')}+ XP
                      {isCurrent && tier.hasSubTiers && rankInfo.subTier
                        ? ` · Kademe ${rankInfo.subTier}`
                        : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Achievements Grid with Category & Status Filters + Claimable XP */}
      <section className="mt-10">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-[#F1F5F9]">
              <Award className="h-5 w-5 text-amber-400" aria-hidden="true" />
              <span>{t.achievementsTitle}</span>
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              {t.achievementsSubtitle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {unclaimedItems.length > 0 && (
              <button
                type="button"
                onClick={() => onClaimAllAchievements(unclaimedItems)}
                className="rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#141008] transition-colors hover:bg-amber-300 whitespace-nowrap"
              >
                {t.claimAll} ({unclaimedItems.length})
              </button>
            )}
            <span className="font-mono text-xs tabular-nums text-[#CBD5E1]">
              {achievementSummary.unlockedCount} / {achievementSummary.totalCount} {t.unlockedCountLabel}
            </span>
          </div>
        </div>

        {/* Category + Status filters */}
        <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-1 overflow-x-auto rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1">
            {ACHIEVEMENT_CATEGORIES.map((cat) => {
              const active = achCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setAchCategory(cat.id)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: 'Hepsi' },
                { id: 'unlocked', label: 'Açılanlar' },
                { id: 'locked', label: 'Kilitliler' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAchStatus(opt.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                  achStatus === opt.id
                    ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAchievements.length === 0 ? (
          <div className="mt-4 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-8 text-center text-xs text-[#94A3B8]">
            Bu filtreye uyan başarım bulunamadı.
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredAchievements.map((item) => (
              <div
                key={item.id}
                className={`flex flex-col justify-between rounded-xl border p-4 transition-colors ${
                  item.unlocked
                    ? 'border-[var(--kl-border-hover)] bg-[var(--kl-surface)]'
                    : 'border-[var(--kl-border)] bg-[var(--kl-surface)] opacity-80'
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#F1F5F9]">{item.title}</p>
                      <p className="mt-0.5 text-xs text-[#94A3B8]">{item.description}</p>
                    </div>
                    {item.unlocked ? (
                      <CheckCircle2
                        className="h-4 w-4 shrink-0"
                        style={{ color: item.accentHex }}
                        aria-hidden="true"
                      />
                    ) : (
                      <Lock className="h-4 w-4 shrink-0 text-[#64748B]" aria-hidden="true" />
                    )}
                  </div>
                </div>

                <div className="mt-3">
                  <div className="flex items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-[#94A3B8]">
                    <span>
                      {item.current.toLocaleString('tr-TR')} / {item.target.toLocaleString('tr-TR')}
                    </span>
                    {item.unlocked && !item.claimed ? (
                      <button
                        type="button"
                        onClick={() => onClaimAchievement(item.id, item.rewardXp)}
                        className="rounded-md bg-amber-400 px-2 py-0.5 font-sans text-[11px] font-bold text-[#141008] hover:bg-amber-300 whitespace-nowrap"
                      >
                        +{item.rewardXp} XP Al
                      </button>
                    ) : item.claimed ? (
                      <span style={{ color: item.accentHex }}>Alındı (+{item.rewardXp} XP)</span>
                    ) : (
                      <span className="text-[#64748B]">+{item.rewardXp} XP</span>
                    )}
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
                    <div
                      className="h-full rounded-full transition-transform duration-300 origin-left"
                      style={{
                        backgroundColor: item.unlocked ? item.accentHex : '#475569',
                        transform: `scaleX(${item.progressRatio})`,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Section breakdown */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Kısım Bazlı İlerleme</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {SECTIONS.map((sec) => {
            const secUnits = units.filter((u) => u.section === sec.id);
            const secDone = secUnits.filter((u) => progress.completedIds.includes(u.id)).length;
            const ratio = secDone / Math.max(1, secUnits.length);
            return (
              <div
                key={sec.id}
                className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5"
              >
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[15px] font-semibold text-[#F1F5F9]">{sec.title}</h3>
                  <span className="font-mono text-xs tabular-nums text-[var(--kl-accent-text)]">
                    {secDone} / {secUnits.length} ders
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#94A3B8]">{sec.subtitle}</p>
                <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
                  <div
                    className="h-full rounded-full bg-[var(--kl-accent)] transition-transform duration-300 origin-left"
                    style={{ transform: `scaleX(${ratio})` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Per-course breakdown */}
      <section className="mt-10">
        <h2 className="font-display text-xl font-bold text-[#F1F5F9]">Kurslara Göre Durum</h2>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {COURSES.map((course) => {
            const lessons = getLessonsForCourse(course.id);
            const done = lessons.filter((l) => progress.completedIds.includes(l.id)).length;
            const ratio = done / Math.max(1, lessons.length);
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => onOpenCourse(course.id)}
                className="group rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4 text-left transition-colors hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold" style={{ color: course.accentHex }}>
                    {course.language}
                  </span>
                  <span className="font-mono text-xs tabular-nums text-[#CBD5E1]">
                    {done}/{lessons.length}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-[#64748B] truncate">{course.platformNote}</p>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
                  <div
                    className="h-full rounded-full transition-transform duration-300 origin-left"
                    style={{
                      backgroundColor: course.accentHex,
                      transform: `scaleX(${ratio})`,
                    }}
                  />
                </div>
                <span className="mt-3 inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8] group-hover:text-[var(--kl-accent-text)]">
                  Kursa git
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Local Data Backup / Restore / Reset */}
      <section className="mt-12 border-t border-[var(--kl-border)] pt-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.manageDataTitle}</h2>
            <p className="mt-0.5 text-xs text-[#94A3B8]">
              {t.manageDataSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleFileSelected}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                onExportBackup();
                setBackupNotice({ type: 'ok', text: `${t.exportBackup} OK` });
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)] whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
              <span>{t.exportBackup}</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3.5 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)] whitespace-nowrap shrink-0"
            >
              <Upload className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              <span>{t.importBackup}</span>
            </button>

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.resetBtn}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                    setBackupNotice(null);
                  }}
                  className="rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-rose-500 whitespace-nowrap shrink-0"
                >
                  {t.confirmReset}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
                >
                  {t.cancel}
                </button>
              </div>
            )}
          </div>
        </div>

        {backupNotice && (
          <p
            role="status"
            className={`rounded-lg border px-3 py-2 text-xs font-medium ${
              backupNotice.type === 'ok'
                ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                : 'border-rose-500/35 bg-rose-500/10 text-rose-300'
            }`}
          >
            {backupNotice.text}
          </p>
        )}
      </section>
    </main>
  );
}
