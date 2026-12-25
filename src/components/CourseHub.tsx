import { useMemo, useState } from 'react';
import { Award, ArrowRight, CheckCircle2, Flame, Gamepad2, Search, Shuffle, Target, Trophy, X } from 'lucide-react';
import { COURSES, LANGUAGE_META, SECTIONS, getLessonsForCourse } from '../data/curriculum';
import type { CourseId, CourseMeta, LessonUnit, ProgressState } from '../types/curriculum';
import { DAILY_GOAL_OPTIONS } from '../utils/dailyGoal';
import type { DailyQuestItem } from '../utils/dailyQuests';
import { TRANSLATIONS, formatLocalizedNumber, type LocaleId } from '../utils/i18n';
import { getRankInfo } from '../utils/ranks';
import { RankBadge } from './RankBadge';

const COVER_IMAGE_SRC = `${import.meta.env.BASE_URL}assets/aistudio/Gemini_Generated_Image_1460f315a80e1fc4_fa6a66d3.jpeg`;

interface CourseHubProps {
  units: LessonUnit[];
  progress: ProgressState;
  effectiveStreak: number;
  dailyQuests: DailyQuestItem[];
  todayXp: number;
  dailyGoalXp: number;
  locale: LocaleId;
  unclaimedAchievementsCount: number;
  sectionFilter: 'all' | 1 | 2;
  onSectionFilterChange: (val: 'all' | 1 | 2) => void;
  onDailyGoalChange: (xp: number) => void;
  onSelectCourse: (courseId: CourseId) => void;
  onOpenLesson: (unit: LessonUnit) => void;
  onClaimQuest: (questId: string) => void;
  onOpenRanks: () => void;
  onOpenLeagues: () => void;
  onOpenGameLab?: () => void;
  onStartRecommended: () => void;
  onStartRandom: () => void;
}

function CourseCard({
  course,
  completedIds,
  onSelect,
}: {
  course: CourseMeta;
  completedIds: string[];
  onSelect: () => void;
}) {
  const lessons = getLessonsForCourse(course.id);
  const doneCount = lessons.filter((l) => completedIds.includes(l.id)).length;
  const totalXp = lessons.reduce((sum, l) => sum + l.xp, 0);
  const earnedXp = lessons
    .filter((l) => completedIds.includes(l.id))
    .reduce((sum, l) => sum + l.xp, 0);
  const ratio = doneCount / Math.max(1, lessons.length);
  const isFinished = doneCount === lessons.length;

  return (
    <button
      type="button"
      onClick={onSelect}
      className="group flex h-full w-full flex-col justify-between rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5 text-left transition-colors duration-150 hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)]"
    >
      <div>
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-semibold"
              style={{
                backgroundColor: `${course.accentHex}1F`,
                color: course.accentHex,
              }}
            >
              {course.shortLabel}
            </span>
            <div>
              <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                {course.title}
              </h3>
              <p className="text-xs text-[#94A3B8]">
                {course.platformNote}
              </p>
            </div>
          </div>
          <span className="font-mono text-xs tabular-nums text-[#94A3B8] whitespace-nowrap shrink-0">
            {doneCount} / {lessons.length} ders
          </span>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-[#CBD5E1]">
          {course.description}
        </p>

        <p className="mt-3 font-mono text-xs text-[#64748B] truncate">
          {course.topicsPreview}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-[var(--kl-border)]">
        <div className="flex items-center justify-between text-xs text-[#94A3B8]">
          <span className="font-mono tabular-nums">
            {earnedXp} / {totalXp} XP
          </span>
          <span
            className="inline-flex items-center gap-1 font-semibold transition-transform duration-150 group-hover:translate-x-0.5 whitespace-nowrap"
            style={{ color: 'var(--kl-accent-text)' }}
          >
            {isFinished ? 'Tekrar Et' : doneCount > 0 ? 'Devam Et' : 'Kursa Gir'}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
        </div>
        <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
          <div
            className="h-full rounded-full transition-transform duration-300 origin-left"
            style={{
              backgroundColor: isFinished ? 'var(--kl-accent)' : course.accentHex,
              transform: `scaleX(${ratio})`,
            }}
          />
        </div>
      </div>
    </button>
  );
}

export function CourseHub({
  units,
  progress,
  effectiveStreak,
  dailyQuests,
  todayXp,
  dailyGoalXp,
  locale,
  unclaimedAchievementsCount,
  sectionFilter,
  onSectionFilterChange,
  onDailyGoalChange,
  onSelectCourse,
  onOpenLesson,
  onClaimQuest,
  onOpenRanks,
  onOpenLeagues,
  onOpenGameLab,
  onStartRecommended,
  onStartRandom,
}: CourseHubProps) {
  const t = TRANSLATIONS[locale];
  const [searchQuery, setSearchQuery] = useState('');
  const completedCount = progress.completedIds.length;
  const totalCount = units.length;
  const completionPct = Math.round((completedCount / Math.max(1, totalCount)) * 100);
  const rankInfo = getRankInfo(progress.xp);
  const completedSet = useMemo(() => new Set(progress.completedIds), [progress.completedIds]);

  const visibleSections = SECTIONS.filter((s) =>
    sectionFilter === 'all' ? true : s.id === sectionFilter,
  );

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLocaleLowerCase('tr-TR');
    if (q.length < 2) return [];
    return units
      .filter((u) => {
        const hay = `${u.title} ${u.topic} ${u.chapter} ${u.language}`.toLocaleLowerCase('tr-TR');
        return hay.includes(q);
      })
      .slice(0, 8);
  }, [searchQuery, units]);

  const questsCompletedCount = dailyQuests.filter((q) => q.completed).length;

  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 pb-20 pt-5 sm:px-8 sm:pt-7">
      <section className="flex flex-col gap-5 border-b border-[var(--kl-border)] pb-7">
        {/* Clean editorial cover hero featuring the user's exact uploaded KodLingo cover */}
        <div className="flex flex-col-reverse items-center justify-between gap-6 rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 sm:flex-row sm:p-8">
          <div className="max-w-[660px] flex-1">
            <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
              {t.hero.title}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#94A3B8]">
              {t.hero.subtitle}
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onStartRecommended}
                className="inline-flex items-center gap-2 rounded-lg bg-[var(--kl-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                <span>{completedCount === 0 ? t.hero.startLesson : t.hero.continueLesson}</span>
                <ArrowRight className="h-4 w-4 rtl:rotate-180" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={onOpenLeagues}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2.5 text-sm font-medium text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)] whitespace-nowrap"
              >
                <Trophy className="h-4 w-4 text-amber-400" aria-hidden="true" />
                <span>{t.hero.leagues}</span>
              </button>
              {onOpenGameLab && (
                <button
                  type="button"
                  onClick={onOpenGameLab}
                  className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-300 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 whitespace-nowrap"
                >
                  <Gamepad2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                  <span>{t.nav.workshop}</span>
                </button>
              )}
              <button
                type="button"
                onClick={onStartRandom}
                className="inline-flex items-center gap-2 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2.5 text-sm font-medium text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)] whitespace-nowrap"
              >
                <Shuffle className="h-4 w-4 text-sky-400" aria-hidden="true" />
                <span>{t.hero.randomLesson}</span>
              </button>
            </div>
          </div>

          <div className="w-full max-w-[260px] shrink-0 overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] sm:w-[250px]">
            <img
              src={COVER_IMAGE_SRC}
              alt="KodLingo uygulama kapağı"
              className="aspect-square w-full object-cover"
            />
          </div>
        </div>

        {/* Clean 4-column KPI strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <Award className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
              <span>{t.kpi.totalXp}</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
              {formatLocalizedNumber(progress.xp, locale)}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-3">
            <div className="flex items-center gap-2 text-xs text-[#94A3B8]">
              <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>{t.kpi.streak}</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
              {effectiveStreak} {t.kpi.days}
            </p>
          </div>

          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-3">
            <div className="flex items-center justify-between text-xs text-[#94A3B8]">
              <span>{t.kpi.completedLessons}</span>
              <span className="font-mono tabular-nums text-[#64748B]">{completionPct}%</span>
            </div>
            <p className="mt-1.5 font-mono text-2xl font-semibold tabular-nums text-[#F1F5F9]">
              {completedCount} / {totalCount}
            </p>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
              <div
                className="h-full rounded-full transition-transform duration-300 origin-left rtl:origin-right"
                style={{
                  backgroundColor: 'var(--kl-accent)',
                  transform: `scaleX(${completedCount / Math.max(1, totalCount)})`,
                }}
              />
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenRanks}
            className="group rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-3 text-left transition-colors hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)]"
          >
            <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <span>{t.kpi.rank}</span>
              <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                {rankInfo.isMaxRank
                  ? t.kpi.peak
                  : `${formatLocalizedNumber(rankInfo.xpRemaining, locale)} ${t.kpi.xpLeft}`}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2.5">
              <RankBadge rankId={rankInfo.tier.id} size="sm" />
              <span
                className="truncate font-display text-lg font-bold"
                style={{ color: rankInfo.tier.accentHex }}
              >
                {rankInfo.displayName}
              </span>
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-bg)]">
              <div
                className="h-full rounded-full transition-transform duration-300 origin-left rtl:origin-right"
                style={{
                  backgroundColor: rankInfo.tier.accentHex,
                  transform: `scaleX(${rankInfo.progressRatio})`,
                }}
              />
            </div>
          </button>
        </div>

        {/* Daily Quests & XP Goal Strip */}
        <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Target className="h-4 w-4 text-[var(--kl-accent-text)]" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-[#F1F5F9]">{t.daily.title}</h2>
              <span className="font-mono text-xs tabular-nums text-[#94A3B8]">
                ({questsCompletedCount}/{dailyQuests.length})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {unclaimedAchievementsCount > 0 && (
                <button
                  type="button"
                  onClick={onOpenRanks}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-1 text-[11px] font-semibold text-amber-300 transition-colors hover:bg-amber-500/25 whitespace-nowrap"
                >
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{unclaimedAchievementsCount} {t.daily.rewardReady}</span>
                </button>
              )}
              <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] p-0.5">
                {DAILY_GOAL_OPTIONS.map((opt) => {
                  const active = dailyGoalXp === opt.xp;
                  return (
                    <button
                      key={opt.xp}
                      type="button"
                      onClick={() => onDailyGoalChange(opt.xp)}
                      title={`${opt.label} hedef: günlük ${opt.xp} XP`}
                      className={`rounded-md px-2 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'bg-[var(--kl-surface-alt)] text-[var(--kl-accent-text)]'
                          : 'text-[#64748B] hover:text-[#E2E8F0]'
                      }`}
                    >
                      {opt.xp} XP
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-center gap-3">
            <span className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              {t.daily.goalLabel}
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--kl-bg)]">
              <div
                className="h-full rounded-full transition-transform duration-300 origin-left"
                style={{
                  backgroundColor: todayXp >= dailyGoalXp ? 'var(--kl-accent)' : '#38BDF8',
                  transform: `scaleX(${Math.min(1, todayXp / Math.max(1, dailyGoalXp))})`,
                }}
              />
            </div>
            <span className="font-mono text-[11px] tabular-nums text-[#CBD5E1] whitespace-nowrap">
              {todayXp} / {dailyGoalXp} XP
            </span>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-3">
            {dailyQuests.map((quest) => (
              <div
                key={quest.id}
                className="flex flex-col justify-between rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#F1F5F9]">{quest.title}</p>
                      <p className="mt-0.5 text-[11px] text-[#94A3B8]">{quest.description}</p>
                    </div>
                    <span className="font-mono text-[11px] font-semibold text-amber-300 whitespace-nowrap shrink-0">
                      +{quest.rewardXp} XP
                    </span>
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-[11px] text-[#64748B]">
                    <span className="font-mono tabular-nums">
                      {quest.current} / {quest.target}
                    </span>
                    {quest.claimed ? (
                      <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                        <span>{t.daily.claimed}</span>
                      </span>
                    ) : quest.completed ? (
                      <button
                        type="button"
                        onClick={() => onClaimQuest(quest.id)}
                        className="rounded-md bg-[var(--kl-accent)] px-2 py-0.5 text-[11px] font-semibold text-[var(--kl-accent-ink)] hover:opacity-90 transition-opacity"
                      >
                        {t.daily.claim}
                      </button>
                    ) : (
                      <span>{Math.round(quest.progressRatio * 100)}%</span>
                    )}
                  </div>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[var(--kl-surface-alt)]">
                  <div
                    className="h-full rounded-full transition-transform duration-300 origin-left"
                    style={{
                      backgroundColor: quest.completed ? 'var(--kl-accent)' : '#38BDF8',
                      transform: `scaleX(${quest.progressRatio})`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section Filter Tabs & Instant Lesson Search */}
      <section
        aria-label="Course filters and search"
        className="mt-6 flex flex-col gap-3 md:flex-row md:items-center md:justify-between"
      >
        <div className="inline-flex items-center gap-1 overflow-x-auto rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1">
          {(
            [
              { id: 'all', label: `${t.hub.filterAll} (${COURSES.length} · ${totalCount})` },
              { id: 1, label: `${t.hub.filterPart1} (${COURSES.filter((c) => c.section === 1).length})` },
              { id: 2, label: `${t.hub.filterPart2} (${COURSES.filter((c) => c.section === 2).length})` },
            ] as const
          ).map((tab) => {
            const active = sectionFilter === tab.id;
            return (
              <button
                key={String(tab.id)}
                type="button"
                onClick={() => onSectionFilterChange(tab.id)}
                className={`rounded-md px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)] ${
                  active
                    ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:max-w-sm">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={t.hub.searchPlaceholder}
            aria-label={t.hub.searchPlaceholder}
            className="w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] py-2 ps-9 pe-8 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear"
              className="absolute end-2.5 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#F1F5F9]"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
          {searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full z-30 mt-2 overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] shadow-xl">
              {searchResults.length === 0 ? (
                <p className="px-3.5 py-3 text-xs text-[#94A3B8]">
                  {t.hub.noSearchResults}
                </p>
              ) : (
                <ul className="divide-y divide-[var(--kl-border)] max-h-80 overflow-y-auto kod-scroll">
                  {searchResults.map((unit) => {
                    const meta = LANGUAGE_META[unit.language];
                    const isDone = completedSet.has(unit.id);
                    return (
                      <li key={unit.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            onOpenLesson(unit);
                          }}
                          className="flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-[var(--kl-surface-alt)]"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-xs font-semibold text-[#F1F5F9]">
                              {unit.title}
                            </p>
                            <p className="mt-0.5 truncate text-[11px] text-[#94A3B8]">
                              <span className="font-medium" style={{ color: meta.accentHex }}>
                                {unit.language}
                              </span>{' '}
                              · Ders {unit.lessonNumber} · {unit.topic}
                            </p>
                          </div>
                          {isDone ? (
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                          ) : (
                            <span className="font-mono text-[10px] text-[#64748B] shrink-0">
                              +{unit.xp} XP
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Dedicated Course Cards per Section */}
      <div className="mt-8 space-y-12">
        {visibleSections.map((section) => {
          const sectionCourses = COURSES.filter((c) => c.section === section.id);
          const sectionLessons = units.filter((u) => u.section === section.id);
          const sectionDone = sectionLessons.filter((l) =>
            progress.completedIds.includes(l.id),
          ).length;

          return (
            <section key={section.id} aria-labelledby={`hub-sec-${section.id}`}>
              <div className="mb-5 flex flex-col gap-1 border-b border-[var(--kl-border)] pb-3 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <h2
                    id={`hub-sec-${section.id}`}
                    className="font-display text-2xl font-bold text-[#F1F5F9]"
                  >
                    {section.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#94A3B8]">{section.subtitle}</p>
                </div>
                <p className="font-mono text-xs tabular-nums text-[#94A3B8] whitespace-nowrap shrink-0">
                  {sectionDone} / {sectionLessons.length} ders tamamlandı
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {sectionCourses.map((course) => (
                  <CourseCard
                    key={course.id}
                    course={course}
                    completedIds={progress.completedIds}
                    onSelect={() => onSelectCourse(course.id)}
                  />
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
