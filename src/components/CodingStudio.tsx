import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  CircleAlert,
  Copy,
  Eye,
  Lightbulb,
  Minus,
  NotebookPen,
  Pause,
  Play,
  Plus,
  RotateCcw,
  Terminal,
  Timer,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import { LANGUAGE_CHEAT_SHEETS } from '../data/cheatSheets';
import { LANGUAGE_META } from '../data/curriculum';
import type { CheckResult, LessonUnit } from '../types/curriculum';
import { checkUnitCode } from '../utils/codeChecker';
import { loadEditorFontSize, saveEditorFontSize } from '../utils/dailyGoal';
import { TRANSLATIONS, type LocaleId } from '../utils/i18n';
import {
  loadSoundEnabled,
  playClaimSound,
  playErrorSound,
  playRankUpSound,
  playSuccessSound,
  saveSoundEnabled,
} from '../utils/sound';

interface CodingStudioProps {
  unit: LessonUnit;
  totalUnits: number;
  isCompleted: boolean;
  initialCode: string;
  note: string;
  locale: LocaleId;
  syncRevision: number;
  prevUnit: LessonUnit | null;
  nextUnit: LessonUnit | null;
  onCodeChange: (unitId: string, code: string) => void;
  onNoteChange: (unitId: string, text: string) => void;
  onUnitPassed: (unit: LessonUnit) => {
    xpGained: number;
    newlyCompleted: boolean;
    rankUpLabel?: string;
  };
  onBackToMap: () => void;
  onNavigateUnit: (unit: LessonUnit) => void;
}

export function CodingStudio({
  unit,
  totalUnits,
  isCompleted,
  initialCode,
  note,
  locale,
  syncRevision,
  prevUnit,
  nextUnit,
  onCodeChange,
  onNoteChange,
  onUnitPassed,
  onBackToMap,
  onNavigateUnit,
}: CodingStudioProps) {
  const t = TRANSLATIONS[locale].studio;
  const [code, setCode] = useState(initialCode);
  const [showHint, setShowHint] = useState(false);
  const [showNotes, setShowNotes] = useState(false);
  const [showCheatSheet, setShowCheatSheet] = useState(false);
  const [copiedSnippetIdx, setCopiedSnippetIdx] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => loadSoundEnabled());
  const [editorFontSize, setEditorFontSize] = useState(() => loadEditorFontSize());
  const [timerMode, setTimerMode] = useState<'focus' | 'break'>('focus');
  const [timerRunning, setTimerRunning] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [rewardBanner, setRewardBanner] = useState<{
    xpGained: number;
    newlyCompleted: boolean;
    rankUpLabel?: string;
  } | null>(null);
  const [outputTab, setOutputTab] = useState<'console' | 'preview'>(
    unit.isHtmlPreview ? 'preview' : 'console',
  );
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const initialCodeRef = useRef(initialCode);
  initialCodeRef.current = initialCode;

  useEffect(() => {
    setCode(initialCodeRef.current);
    setShowHint(false);
    setResult(null);
    setRewardBanner(null);
    setCopied(false);
    setCopiedSnippetIdx(null);
    setOutputTab(unit.isHtmlPreview ? 'preview' : 'console');
  }, [unit.id, unit.isHtmlPreview, syncRevision]);

  useEffect(() => {
    if (!timerRunning) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setTimerRunning(false);
          playClaimSound();
          const nextMode = timerMode === 'focus' ? 'break' : 'focus';
          setTimerMode(nextMode);
          return nextMode === 'focus' ? 25 * 60 : 5 * 60;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerMode]);

  const meta = LANGUAGE_META[unit.language];
  const cheatSnippets = LANGUAGE_CHEAT_SHEETS[unit.language] ?? [];
  const lineCount = Math.max(8, code.split('\n').length);
  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, '0')}:${String(
    secondsLeft % 60,
  ).padStart(2, '0')}`;

  const adjustFontSize = (delta: number) => {
    setEditorFontSize((prev) => {
      const next = Math.max(12, Math.min(20, prev + delta));
      saveEditorFontSize(next);
      return next;
    });
  };

  const handleToggleTimerMode = () => {
    setTimerRunning(false);
    setTimerMode((prev) => {
      const next = prev === 'focus' ? 'break' : 'focus';
      setSecondsLeft(next === 'focus' ? 25 * 60 : 5 * 60);
      return next;
    });
  };

  const handleCopySnippet = async (snippetCode: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(snippetCode);
      setCopiedSnippetIdx(idx);
      window.setTimeout(() => {
        setCopiedSnippetIdx((curr) => (curr === idx ? null : curr));
      }, 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleToggleSound = () => {
    setSoundEnabled((prev) => {
      const next = !prev;
      saveSoundEnabled(next);
      return next;
    });
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleCodeEdit = (value: string) => {
    setCode(value);
    onCodeChange(unit.id, value);
  };

  const handleCheckCode = () => {
    const check = checkUnitCode(unit, code);
    setResult(check);
    if (check.passed) {
      const outcome = onUnitPassed(unit);
      setRewardBanner(outcome);
      if (outcome.rankUpLabel) {
        playRankUpSound();
      } else {
        playSuccessSound();
      }
    } else {
      setRewardBanner(null);
      playErrorSound();
    }
    if (!unit.isHtmlPreview) {
      setOutputTab('console');
    }
  };

  const handleReset = () => {
    setCode(unit.starterCode);
    onCodeChange(unit.id, unit.starterCode);
    setResult(null);
    setRewardBanner(null);
  };

  const handleShowSolution = () => {
    setCode(unit.solutionCode);
    onCodeChange(unit.id, unit.solutionCode);
    setShowHint(true);
    setResult(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleCheckCode();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = code.substring(0, start) + '    ' + code.substring(end);
      handleCodeEdit(next);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = textareaRef.current.selectionEnd = start + 4;
        }
      });
    }
  };

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 px-4 pb-10 pt-5 sm:px-6 lg:min-h-[calc(100vh-4rem)]">
      {/* Studio Sub-header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--kl-border)] pb-3.5">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToMap}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{unit.language} {t.courseSuffix}</span>
          </button>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-xs text-[#94A3B8]">
              <span className="font-mono tabular-nums">
                {String(unit.lessonNumber).padStart(2, '0')} / {totalUnits}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-semibold" style={{ color: meta.accentHex }}>
                {unit.language}
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">+{unit.xp} XP</span>
              {isCompleted && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-emerald-400 font-medium">{t.completed}</span>
                </>
              )}
            </div>
            <h1 className="truncate font-display text-lg font-bold text-[#F1F5F9] sm:text-xl">
              {unit.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {/* Compact Pomodoro Focus Timer */}
          <div className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2 py-1">
            <Timer
              className={`h-3.5 w-3.5 ${
                timerRunning
                  ? timerMode === 'focus'
                    ? 'text-[var(--kl-accent-text)]'
                    : 'text-sky-400'
                  : 'text-[#64748B]'
              }`}
              aria-hidden="true"
            />
            <button
              type="button"
              onClick={handleToggleTimerMode}
              title={timerMode === 'focus' ? 'Mola moduna geç (5 dk)' : 'Odak moduna geç (25 dk)'}
              className="font-mono text-xs font-semibold tabular-nums text-[#E2E8F0] hover:text-white px-1"
            >
              {formattedTimer}
            </button>
            <button
              type="button"
              onClick={() => setTimerRunning((v) => !v)}
              aria-label={timerRunning ? 'Odak sayacını duraklat' : 'Odak sayacını başlat'}
              className="rounded p-0.5 text-[#94A3B8] hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
            >
              {timerRunning ? (
                <Pause className="h-3 w-3" aria-hidden="true" />
              ) : (
                <Play className="h-3 w-3" aria-hidden="true" />
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={handleToggleSound}
            aria-label={soundEnabled ? 'Ses efektlerini kapat' : 'Ses efektlerini aç'}
            title={soundEnabled ? 'Ses efektleri açık' : 'Ses efektleri kapalı'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
          >
            {soundEnabled ? (
              <Volume2 className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
            ) : (
              <VolumeX className="h-3.5 w-3.5 text-[#64748B]" aria-hidden="true" />
            )}
          </button>
          <button
            type="button"
            disabled={!prevUnit}
            onClick={() => prevUnit && onNavigateUnit(prevUnit)}
            aria-label="Önceki ders"
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.prev}</span>
          </button>
          <button
            type="button"
            disabled={!nextUnit}
            onClick={() => nextUnit && onNavigateUnit(nextUnit)}
            aria-label={t.next}
            className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            <span className="hidden sm:inline">{t.next}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Two-Zone Codecademy Split Workspace */}
      <div className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12 lg:items-stretch">
        {/* Left Zone: Instructions, Expected Output, Hint & Criteria */}
        <section
          aria-label="Lesson instructions"
          className="flex flex-col gap-5 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5 lg:col-span-5"
        >
          <div>
            <h2 className="text-xs font-semibold text-[#94A3B8]">{t.shortDesc}</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{unit.lesson}</p>
          </div>

          <div className="border-t border-[var(--kl-border)] pt-4">
            <h2 className="text-xs font-semibold text-[#94A3B8]">{t.task}</h2>
            <p className="mt-2 text-[15px] font-medium leading-relaxed text-[#F1F5F9]">
              {unit.task}
            </p>
          </div>

          {/* Expected Output */}
          <div className="border-t border-[var(--kl-border)] pt-4">
            <h2 className="text-xs font-semibold text-[#94A3B8]">{t.expectedOutput}</h2>
            <pre className="mt-2 overflow-x-auto rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3.5 py-2.5 font-mono text-xs leading-relaxed text-emerald-300">
              {unit.expectedOutput}
            </pre>
          </div>

          {/* Hint toggle */}
          <div className="border-t border-[var(--kl-border)] pt-4">
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={showHint}
                onClick={() => setShowHint((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#2B3548] bg-[#181E2C] px-3 py-1.5 text-xs font-semibold text-sky-300 transition-colors hover:bg-[#1E2638] whitespace-nowrap shrink-0"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showHint ? t.hideHint : t.showHint}</span>
              </button>
              <button
                type="button"
                onClick={handleShowSolution}
                className="text-xs font-medium text-[#94A3B8] underline-offset-4 hover:text-[#F1F5F9] hover:underline whitespace-nowrap shrink-0"
              >
                {t.showSolution}
              </button>
            </div>
            {showHint && (
              <div className="mt-3 rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 text-xs leading-relaxed text-sky-100">
                {unit.hint}
              </div>
            )}
          </div>

          {/* Criteria Checklist */}
          <div className="border-t border-[var(--kl-border)] pt-4">
            <h2 className="text-xs font-semibold text-[#94A3B8]">{t.criteria}</h2>
            <ul className="mt-2.5 space-y-2">
              {unit.checks.map((rule) => {
                const evaluated = result?.criteria.find((c) => c.id === rule.id);
                return (
                  <li key={rule.id} className="flex items-start gap-2.5 text-xs leading-relaxed">
                    {!evaluated ? (
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" aria-hidden="true" />
                    ) : evaluated.passed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                    )}
                    <div>
                      <span
                        className={
                          !evaluated
                            ? 'text-[#CBD5E1]'
                            : evaluated.passed
                              ? 'text-emerald-300'
                              : 'text-rose-200'
                        }
                      >
                        {rule.label}
                      </span>
                      {evaluated && !evaluated.passed && evaluated.errorMessage && (
                        <p className="mt-0.5 text-[11px] text-rose-300/90">
                          {evaluated.errorMessage}
                        </p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Personal Lesson Notes */}
          <div className="border-t border-[var(--kl-border)] pt-4">
            <button
              type="button"
              aria-expanded={showNotes}
              onClick={() => setShowNotes((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
            >
              <span className="inline-flex items-center gap-1.5">
                <NotebookPen className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
                <span>{t.myNotes}{note.trim().length > 0 ? ` (${t.saved})` : ''}</span>
              </span>
              <span className="text-[11px] font-medium text-[#64748B]">
                {showNotes ? t.hide : t.open}
              </span>
            </button>
            {showNotes && (
              <div className="mt-2.5">
                <label htmlFor="kodlingo-lesson-note" className="sr-only">
                  {t.myNotes}
                </label>
                <textarea
                  id="kodlingo-lesson-note"
                  value={note}
                  onChange={(e) => onNoteChange(unit.id, e.target.value)}
                  rows={3}
                  maxLength={4000}
                  placeholder={t.notesPlaceholder}
                  className="w-full resize-y rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] p-2.5 text-xs leading-relaxed text-[#E2E8F0] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
                />
              </div>
            )}
          </div>

          {/* Language Syntax Cheat Sheet */}
          <div className="border-t border-[var(--kl-border)] pt-4">
            <button
              type="button"
              aria-expanded={showCheatSheet}
              onClick={() => setShowCheatSheet((prev) => !prev)}
              className="flex w-full items-center justify-between text-xs font-semibold text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
            >
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                <span>{unit.language} {t.cheatSheet}</span>
              </span>
              <span className="text-[11px] font-medium text-[#64748B]">
                {showCheatSheet ? t.hide : t.open}
              </span>
            </button>
            {showCheatSheet && (
              <div className="mt-3 space-y-2.5 max-h-64 overflow-y-auto pr-1 kod-scroll">
                {cheatSnippets.map((item, idx) => (
                  <div
                    key={item.title}
                    className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#E2E8F0]">
                        {item.title}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleCopySnippet(item.code, idx)}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
                      >
                        {copiedSnippetIdx === idx ? (
                          <span className="text-emerald-300">{t.copied}</span>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            <span>{t.copy}</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="mt-1.5 overflow-x-auto font-mono text-[11px] leading-relaxed text-emerald-300">
                      {item.code}
                    </pre>
                    <p className="mt-1 text-[10px] text-[#64748B]">{item.note}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Right Zone: Live Code Editor & Console / Preview */}
        <section
          aria-label="Kod editörü ve çıktı konsolu"
          className="flex flex-col overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] lg:col-span-7"
        >
          {/* Editor Header Bar */}
          <div className="flex items-center justify-between gap-3 border-b border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-2.5">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="font-mono text-xs font-semibold truncate"
                style={{ color: meta.accentHex }}
              >
                {unit.fileName}
              </span>
              <span className="text-[#475569]" aria-hidden="true">·</span>
              <span className="text-xs text-[#64748B] whitespace-nowrap">{t.shortcutHint}</span>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <div className="hidden sm:inline-flex items-center rounded-md border border-[var(--kl-border)] bg-[var(--kl-bg)]">
                <button
                  type="button"
                  onClick={() => adjustFontSize(-1)}
                  aria-label="Yazı boyutunu küçült"
                  className="px-1.5 py-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <Minus className="h-3 w-3" aria-hidden="true" />
                </button>
                <span className="px-1 font-mono text-[10px] tabular-nums text-[#CBD5E1]">
                  {editorFontSize}px
                </span>
                <button
                  type="button"
                  onClick={() => adjustFontSize(1)}
                  aria-label="Yazı boyutunu büyüt"
                  className="px-1.5 py-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  <Plus className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span className="text-emerald-300">{t.copied}</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.copy}</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.resetCode}</span>
              </button>
            </div>
          </div>

          {/* Code Input Area with Line Numbers */}
          <div className="relative flex min-h-[260px] flex-1 bg-[var(--kl-bg)]">
            <div
              ref={gutterRef}
              aria-hidden="true"
              style={{ fontSize: `${editorFontSize}px` }}
              className="kod-scroll w-11 shrink-0 select-none overflow-hidden border-r border-[var(--kl-border)] bg-[var(--kl-bg)] py-4 pr-2.5 text-right font-mono leading-[1.65] text-[#475569] tabular-nums"
            >
              {Array.from({ length: lineCount }).map((_, i) => (
                <div key={i}>{i + 1}</div>
              ))}
            </div>
            <label htmlFor="kodlingo-editor" className="sr-only">
              {unit.title} kod editörü ({unit.language})
            </label>
            <textarea
              id="kodlingo-editor"
              ref={textareaRef}
              value={code}
              onChange={(e) => handleCodeEdit(e.target.value)}
              onKeyDown={handleKeyDown}
              onScroll={syncScroll}
              spellCheck={false}
              autoCapitalize="off"
              autoCorrect="off"
              autoComplete="off"
              rows={11}
              style={{ fontSize: `${editorFontSize}px` }}
              className="kod-scroll w-full flex-1 resize-none bg-transparent p-4 font-mono leading-[1.65] text-[#E2E8F0] outline-none placeholder:text-[#475569] focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-emerald-500/40"
            />
          </div>

          {/* Editor Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-3">
            <p className="text-xs text-[#94A3B8]">
              {t.noEnergyNote}
            </p>
            <button
              type="button"
              onClick={handleCheckCode}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2 text-sm font-semibold text-[#052E16] transition-colors duration-150 hover:bg-emerald-400 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-300"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>{t.checkCode}</span>
            </button>
          </div>

          {/* Completion / Feedback Banner */}
          {result && (
            <div
              role="status"
              aria-live="polite"
              className={`flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3 text-sm ${
                result.passed
                  ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-200'
              }`}
            >
              <div className="flex items-center gap-2">
                {result.passed ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                ) : (
                  <XCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                )}
                <span className="font-medium">
                  {result.passed && rewardBanner
                    ? rewardBanner.newlyCompleted
                      ? rewardBanner.rankUpLabel
                        ? `Harika! +${rewardBanner.xpGained} XP kazandın · Rank atladın: ${rewardBanner.rankUpLabel}!`
                        : `Harika! Ders tamamlandı ve +${rewardBanner.xpGained} XP kazandın.`
                      : 'Tüm kontroller geçti! (Bu ders daha önce tamamlandığı için ekstra XP eklenmedi.)'
                    : result.summaryMessage}
                </span>
              </div>
              {result.passed && nextUnit && (
                <button
                  type="button"
                  onClick={() => onNavigateUnit(nextUnit)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#052E16] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
                >
                  <span>{t.nextLesson}</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              {result.passed && !nextUnit && (
                <button
                  type="button"
                  onClick={onBackToMap}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#052E16] transition-colors hover:bg-emerald-400 whitespace-nowrap shrink-0"
                >
                  <span>{t.courseDone}</span>
                </button>
              )}
            </div>
          )}

          {/* Output / Preview Pane */}
          <div className="flex flex-col bg-[#0A0D12]">
            <div className="flex items-center gap-1 border-b border-[var(--kl-border)] px-4 py-2">
              <button
                type="button"
                onClick={() => setOutputTab('console')}
                className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  outputTab === 'console'
                    ? 'bg-[#1B2230] text-[#F1F5F9]'
                    : 'text-[#64748B] hover:text-[#CBD5E1]'
                }`}
              >
                <Terminal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t.consoleOutput}</span>
              </button>
              {unit.isHtmlPreview && (
                <button
                  type="button"
                  onClick={() => setOutputTab('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    outputTab === 'preview'
                      ? 'bg-[#1B2230] text-[#F1F5F9]'
                      : 'text-[#64748B] hover:text-[#CBD5E1]'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{t.livePreview}</span>
                </button>
              )}
            </div>

            {outputTab === 'preview' && unit.isHtmlPreview ? (
              <iframe
                title={`${unit.title} — ${t.livePreview}`}
                sandbox=""
                srcDoc={code}
                className="h-[190px] w-full border-0 bg-[#0F172A]"
              />
            ) : (
              <div className="kod-scroll min-h-[140px] max-h-[210px] overflow-auto px-4 py-3 font-mono text-[13px] leading-relaxed">
                {!result ? (
                  <p className="text-[#64748B]">
                    {t.runPrompt}
                  </p>
                ) : result.outputError ? (
                  <pre className="whitespace-pre-wrap text-rose-300">{result.outputError}</pre>
                ) : result.output ? (
                  <pre
                    className={`whitespace-pre-wrap ${
                      result.passed ? 'text-emerald-300' : 'text-[#E2E8F0]'
                    }`}
                  >
                    {result.output}
                  </pre>
                ) : (
                  <p className="text-[#64748B]">{t.noOutput}</p>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
