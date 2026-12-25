import { useEffect, useState } from 'react';
import { ArrowLeft, Check, Play } from 'lucide-react';
import { COURSES } from '../data/curriculum';
import type { CourseId, CourseMeta, LessonUnit, ProgressState } from '../types/curriculum';

interface CoursePathProps {
  course: CourseMeta;
  lessons: LessonUnit[];
  progress: ProgressState;
  onBackToHub: () => void;
  onSwitchCourse: (courseId: CourseId) => void;
  onOpenLesson: (lesson: LessonUnit) => void;
}

const PATH_OFFSETS = [0, -1, 0, 1];

function getOffsetPx(index: number): number {
  return PATH_OFFSETS[index % PATH_OFFSETS.length] * 72;
}

export function CoursePath({
  course,
  lessons,
  progress,
  onBackToHub,
  onSwitchCourse,
  onOpenLesson,
}: CoursePathProps) {
  const completedCount = lessons.filter((l) => progress.completedIds.includes(l.id)).length;
  const totalXp = lessons.reduce((sum, l) => sum + l.xp, 0);
  const earnedXp = lessons
    .filter((l) => progress.completedIds.includes(l.id))
    .reduce((sum, l) => sum + l.xp, 0);
  const nextLesson =
    lessons.find((l) => !progress.completedIds.includes(l.id)) ?? lessons[0];

  const [chapterFilter, setChapterFilter] = useState<'all' | string>('all');

  useEffect(() => {
    setChapterFilter('all');
  }, [course.id]);

  // Group all lessons into their chapters (9 chapters x 10 lessons = 90 lessons)
  const chapterNames = Array.from(new Set(lessons.map((l) => l.chapter)));
  const visibleChapters =
    chapterFilter === 'all'
      ? chapterNames
      : chapterNames.filter((name) => name === chapterFilter);

  return (
    <main className="mx-auto w-full max-w-[1120px] px-5 pb-20 pt-6 sm:px-8">
      {/* Top Back & Quick Course Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kl-border)] pb-4">
        <button
          type="button"
          onClick={onBackToHub}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tüm Kurslar</span>
        </button>

        <div
          aria-label="Hızlı kurs geçişi"
          className="flex flex-wrap items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1"
        >
          {COURSES.map((c) => {
            const active = c.id === course.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSwitchCourse(c.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#222B3E] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {c.language}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dedicated Course Header Card */}
      <section className="mt-6 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4 max-w-2xl">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-semibold"
              style={{
                backgroundColor: `${course.accentHex}1F`,
                color: course.accentHex,
              }}
            >
              {course.shortLabel}
            </span>
            <div>
              <p className="text-xs text-[#94A3B8]">
                <span>Kısım {course.section}</span>
                <span aria-hidden="true"> · </span>
                <span>{course.platformNote}</span>
                <span aria-hidden="true"> · </span>
                <span className="font-mono tabular-nums">{lessons.length} ders</span>
              </p>
              <h1 className="mt-1 font-display text-2xl font-bold text-[#F1F5F9] sm:text-3xl">
                {course.title}
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-[#CBD5E1]">
                {course.description}
              </p>
            </div>
          </div>

          <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenLesson(nextLesson)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-[#052E16] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>
                {completedCount === 0
                  ? '1. Derse Başla'
                  : completedCount === lessons.length
                    ? 'Kursu Tekrar Et'
                    : `Ders ${nextLesson.lessonNumber}’e Devam Et`}
              </span>
            </button>
            <p className="font-mono text-xs tabular-nums text-[#94A3B8]">
              {completedCount} / {lessons.length} ders · {earnedXp} / {totalXp} XP
            </p>
          </div>
        </div>

        <div className="mt-5 h-2 w-full overflow-hidden rounded-full bg-[#162C3D]">
          <div
            className="h-full rounded-full transition-transform duration-300 origin-left"
            style={{
              backgroundColor: completedCount === lessons.length ? '#10B981' : course.accentHex,
              transform: `scaleX(${completedCount / Math.max(1, lessons.length)})`,
            }}
          />
        </div>
      </section>

      {/* Chapter Filter Bar (Quick jump across 9 chapters / 90 lessons) */}
      <nav
        aria-label="Bölüm filtresi"
        className="mt-7 flex flex-wrap items-center gap-1.5 border-b border-[var(--kl-border)] pb-5"
      >
        <button
          type="button"
          onClick={() => setChapterFilter('all')}
          className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
            chapterFilter === 'all'
              ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
              : 'border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]'
          }`}
        >
          <span>Tümü</span>
          <span className="font-mono tabular-nums text-[#94A3B8]">
            ({lessons.length})
          </span>
        </button>

        {chapterNames.map((chapter, idx) => {
          const chLessons = lessons.filter((l) => l.chapter === chapter);
          const chDone = chLessons.filter((l) =>
            progress.completedIds.includes(l.id),
          ).length;
          const active = chapterFilter === chapter;
          const shortTitle = chapter.includes(':')
            ? chapter.split(':')[0].trim()
            : `Bölüm ${idx + 1}`;
          const isComplete = chDone === chLessons.length && chLessons.length > 0;

          return (
            <button
              key={chapter}
              type="button"
              onClick={() => setChapterFilter(chapter)}
              title={chapter}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-emerald-500/60 bg-emerald-500/15 text-emerald-300'
                  : isComplete
                    ? 'border-emerald-500/35 bg-[#131C19] text-emerald-200 hover:border-emerald-400/60'
                    : 'border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]'
              }`}
            >
              <span>{shortTitle}</span>
              <span className="font-mono tabular-nums text-[#94A3B8]">
                {chDone}/{chLessons.length}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Lessons Organized by Chapter (Winding Duolingo Path) */}
      <div className="mt-9 space-y-12">
        {visibleChapters.map((chapter) => {
          const chapterLessons = lessons.filter((l) => l.chapter === chapter);
          const chapterDone = chapterLessons.filter((l) =>
            progress.completedIds.includes(l.id),
          ).length;

          return (
            <section key={chapter}>
              <div className="mb-8 flex items-end justify-between border-b border-[var(--kl-border)] pb-3">
                <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                  {chapter}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#94A3B8] whitespace-nowrap shrink-0">
                  {chapterDone} / {chapterLessons.length} tamamlandı
                </span>
              </div>

              <div className="relative mx-auto flex max-w-[680px] flex-col items-stretch sm:items-center gap-5 sm:gap-7">
                {chapterLessons.map((lesson, idx) => {
                  const isCompleted = progress.completedIds.includes(lesson.id);
                  const isNext = lesson.id === nextLesson.id && !isCompleted;
                  const offsetPx = getOffsetPx(idx);
                  const nextOffsetPx =
                    idx < chapterLessons.length - 1 ? getOffsetPx(idx + 1) : offsetPx;

                  return (
                    <div
                      key={lesson.id}
                      className="relative flex w-full flex-col sm:items-center"
                    >
                      {idx < chapterLessons.length - 1 && (
                        <svg
                          aria-hidden="true"
                          className="pointer-events-none hidden sm:block absolute top-[44px] h-[64px] w-[280px] overflow-visible"
                          viewBox="-140 0 280 64"
                          fill="none"
                        >
                          <path
                            d={`M ${offsetPx} 0 C ${offsetPx} 34, ${nextOffsetPx} 30, ${nextOffsetPx} 64`}
                            stroke={isCompleted ? '#10B981' : '#263042'}
                            strokeWidth="2.5"
                            strokeDasharray={isCompleted ? undefined : '6 6'}
                          />
                        </svg>
                      )}

                      <div
                        style={{ '--unit-offset': `${offsetPx}px` } as React.CSSProperties}
                        className="w-full sm:w-auto sm:translate-x-[var(--unit-offset)] transition-transform duration-150"
                      >
                        <button
                          type="button"
                          onClick={() => onOpenLesson(lesson)}
                          className={`group flex w-full sm:w-[360px] items-center gap-4 rounded-xl border px-4 py-3.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                            isCompleted
                              ? 'border-emerald-500/40 bg-[#131C19] hover:border-emerald-400/70'
                              : isNext
                                ? 'border-emerald-400/80 bg-[#151D24] hover:bg-[#19232B]'
                                : 'border-[var(--kl-border)] bg-[var(--kl-surface)] hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)]'
                          }`}
                        >
                          <span
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full font-mono text-sm font-semibold tabular-nums transition-transform duration-150 group-hover:scale-105 ${
                              isCompleted
                                ? 'bg-emerald-500 text-[#052E16]'
                                : isNext
                                  ? 'bg-[#1D2B28] text-emerald-300 ring-2 ring-emerald-400'
                                  : 'bg-[#1C2333] text-[#CBD5E1] group-hover:bg-[#252E42]'
                            }`}
                          >
                            {isCompleted ? (
                              <Check className="h-5 w-5 stroke-[2.6]" aria-hidden="true" />
                            ) : isNext ? (
                              <Play className="h-4 w-4 fill-current translate-x-[1px]" aria-hidden="true" />
                            ) : (
                              String(lesson.lessonNumber).padStart(2, '0')
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
                              <span
                                className="font-semibold"
                                style={{ color: course.accentHex }}
                              >
                                Ders {String(lesson.lessonNumber).padStart(2, '0')}
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">+{lesson.xp} XP</span>
                              <span aria-hidden="true">·</span>
                              <span>{lesson.difficulty}</span>
                            </span>
                            <span className="mt-0.5 block truncate text-[15px] font-semibold text-[#F1F5F9]">
                              {lesson.title}
                            </span>
                            <span className="mt-0.5 block truncate text-xs text-[#64748B]">
                              {isCompleted
                                ? 'Tamamlandı — Tekrar pratik yap'
                                : isNext
                                  ? 'Sıradaki ders'
                                  : lesson.topic}
                            </span>
                          </span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </main>
  );
}
