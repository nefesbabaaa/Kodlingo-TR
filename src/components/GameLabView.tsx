import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  CircleAlert,
  Code2,
  Copy,
  Check,
  Cpu,
  Download,
  Lightbulb,
  Play,
  RotateCcw,
  Users,
  XCircle,
} from 'lucide-react';
import { GAME_PROJECTS, type GameProject } from '../data/gameProjects';
import {
  buildGameHtmlDocument,
  checkGameProjectCode,
  downloadStandaloneGameHtml,
  type GameCheckSummary,
  type GameLabState,
} from '../utils/gameSandbox';
import { playClaimSound } from '../utils/sound';

interface GameLabViewProps {
  gameLab: GameLabState;
  onSaveProjectCode: (projectId: string, code: string) => void;
  onCompleteProject: (project: GameProject) => { newlyCompleted: boolean; xpGained: number };
  onOpenCoop?: () => void;
  onBackToHub: () => void;
}

type StudioTab = 'code' | 'concepts' | 'engines';

export function GameLabView({
  gameLab,
  onSaveProjectCode,
  onCompleteProject,
  onOpenCoop,
  onBackToHub,
}: GameLabViewProps) {
  const [selectedId, setSelectedId] = useState<string>(GAME_PROJECTS[0].id);
  const project = useMemo(
    () => GAME_PROJECTS.find((p) => p.id === selectedId) ?? GAME_PROJECTS[0],
    [selectedId],
  );

  const [code, setCode] = useState<string>(
    () => gameLab.savedCode[project.id] ?? project.starterCode,
  );
  const [runCode, setRunCode] = useState<string>(
    () => gameLab.savedCode[project.id] ?? project.starterCode,
  );
  const [runNonce, setRunNonce] = useState(0);
  const [activeTab, setActiveTab] = useState<StudioTab>('code');
  const [showHint, setShowHint] = useState(false);
  const [checkResult, setCheckResult] = useState<GameCheckSummary | null>(null);
  const [rewardMessage, setRewardMessage] = useState<string | null>(null);
  const [copiedEngine, setCopiedEngine] = useState<string | null>(null);

  const gutterRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    const initial = gameLab.savedCode[project.id] ?? project.starterCode;
    setCode(initial);
    setRunCode(initial);
    setRunNonce((n) => n + 1);
    setShowHint(false);
    setCheckResult(null);
    setRewardMessage(null);
    setActiveTab('code');
  }, [project.id]);

  const liveDoc = useMemo(
    () =>
      buildGameHtmlDocument(runCode, {
        width: project.canvasWidth,
        height: project.canvasHeight,
        title: project.title,
      }),
    [runCode, project.canvasWidth, project.canvasHeight, project.title],
  );

  const lineCount = useMemo(() => Math.max(12, code.split('\n').length), [code]);
  const isCompleted = gameLab.completedProjectIds.includes(project.id);
  const completedTotal = gameLab.completedProjectIds.length;

  const handleCodeChange = (next: string) => {
    setCode(next);
    onSaveProjectCode(project.id, next);
  };

  const handleRun = (sourceCode: string = code) => {
    setRunCode(sourceCode);
    setRunNonce((n) => n + 1);
    const result = checkGameProjectCode(project, sourceCode);
    setCheckResult(result);
    if (result.passedAll) {
      const outcome = onCompleteProject(project);
      if (outcome.newlyCompleted) {
        playClaimSound();
        setRewardMessage(`Tebrikler! ${project.shortTitle} tamamlandı ve +${outcome.xpGained} XP kazandın.`);
      } else {
        setRewardMessage('Tüm oyun mekanikleri çalışıyor! İstediğin gibi özelleştirip indirebilirsin.');
      }
    } else {
      setRewardMessage(null);
    }
  };

  const handleReset = () => {
    setCode(project.starterCode);
    onSaveProjectCode(project.id, project.starterCode);
    setRunCode(project.starterCode);
    setRunNonce((n) => n + 1);
    setCheckResult(null);
    setRewardMessage(null);
  };

  const handleShowSolution = () => {
    setCode(project.solutionCode);
    onSaveProjectCode(project.id, project.solutionCode);
    handleRun(project.solutionCode);
  };

  const handleDownload = () => {
    downloadStandaloneGameHtml(project, code);
  };

  const handleEditorKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const next = code.slice(0, start) + '  ' + code.slice(end);
      handleCodeChange(next);
      window.requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  const syncScroll = () => {
    if (gutterRef.current && textareaRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleCopyEngine = async (engine: string, snippet: string) => {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopiedEngine(engine);
      window.setTimeout(() => {
        setCopiedEngine((curr) => (curr === engine ? null : curr));
      }, 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <main className="mx-auto flex w-full max-w-[1360px] flex-col gap-5 px-4 pb-16 pt-5 sm:px-6">
      {/* Header */}
      <header className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--kl-border)] pb-4">
        <div className="min-w-0">
          <div className="flex items-center gap-3 text-xs text-[#94A3B8]">
            <button
              type="button"
              onClick={onBackToHub}
              className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1] transition-colors hover:text-[#F1F5F9]"
            >
              <ArrowLeft className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true" />
              <span>Kurslar</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {completedTotal} / {GAME_PROJECTS.length} proje tamamlandı
            </span>
          </div>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-[#F1F5F9] sm:text-3xl">
            Oyun Atölyesi
          </h1>
          <p className="mt-1 max-w-[68ch] text-sm leading-relaxed text-[#94A3B8]">
            Gerçek oyun mekaniklerini adım adım kodla, canlı ekranda oyna, Godot/Unity/Roblox
            karşılığını gör ve yaptığın oyunu tek tıkla <span className="font-mono text-[#CBD5E1]">.html</span> olarak indir.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {onOpenCoop && (
            <button
              type="button"
              onClick={onOpenCoop}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-4 py-2 text-xs font-semibold text-emerald-300 transition-colors hover:border-emerald-400/60 hover:bg-emerald-500/15 whitespace-nowrap"
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Birlikte Yap</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-2 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-4 py-2 text-xs font-semibold text-[#F1F5F9] transition-colors hover:border-[var(--kl-accent)] hover:text-[var(--kl-accent-text)] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Oyunumu İndir (.html)</span>
          </button>
        </div>
      </header>

      {/* Project Selector */}
      <div
        role="tablist"
        aria-label="Oyun projeleri"
        className="flex items-center gap-2 overflow-x-auto pb-1"
      >
        {GAME_PROJECTS.map((item) => {
          const active = item.id === project.id;
          const done = gameLab.completedProjectIds.includes(item.id);
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedId(item.id)}
              className={`inline-flex items-center gap-2 rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                  : 'border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#94A3B8] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]'
              }`}
            >
              <span className="font-mono text-[11px] tabular-nums text-[#64748B]">
                0{item.order}
              </span>
              <span>{item.shortTitle}</span>
              {done && (
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
        {/* Left: Live Playable Game Canvas + Checkpoints */}
        <section className="flex flex-col gap-4 lg:col-span-5">
          <div className="overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)]">
            <div className="flex items-center justify-between gap-2 border-b border-[var(--kl-border)] px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-[#F1F5F9]">{project.shortTitle}</p>
                <p className="truncate text-[11px] text-[#94A3B8]">{project.controlsHint}</p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setRunNonce((n) => n + 1)}
                  title="Oyunu yeniden başlat"
                  aria-label="Oyunu yeniden başlat"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-[var(--kl-border)] bg-[var(--kl-bg)] text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => handleRun()}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[var(--kl-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Çalıştır</span>
                </button>
              </div>
            </div>

            <div className="bg-[#050d15] p-2">
              <iframe
                key={`${project.id}-${runNonce}`}
                title={`${project.title} canlı oyun önizleme`}
                sandbox="allow-scripts"
                srcDoc={liveDoc}
                className="aspect-[14/9] w-full rounded-lg border border-[#1e293b] bg-[#071521]"
              />
            </div>

            <div className="border-t border-[var(--kl-border)] px-4 py-2.5 text-[11px] text-[#94A3B8]">
              Tuşların çalışması için oyun alanına bir kez tıkla. <span className="font-mono text-[#CBD5E1]">Ctrl+Enter</span> ile kodu anında çalıştırabilirsin.
            </div>
          </div>

          {/* Task & Real Checkpoints */}
          <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <div className="flex items-center justify-between gap-2 text-xs text-[#94A3B8]">
              <span>{project.concept}</span>
              <span className="font-mono tabular-nums text-[var(--kl-accent-text)]">
                +{project.xp} XP {isCompleted ? '· Tamamlandı' : ''}
              </span>
            </div>
            <h2 className="mt-1.5 font-display text-lg font-bold text-[#F1F5F9]">
              {project.title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">{project.challenge}</p>

            <ul className="mt-4 space-y-2 border-t border-[var(--kl-border)] pt-3.5">
              {project.checkpoints.map((cp) => {
                const res = checkResult?.items.find((i) => i.id === cp.id);
                return (
                  <li key={cp.id} className="flex items-start gap-2.5 text-xs leading-relaxed">
                    {!res ? (
                      <CircleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#475569]" aria-hidden="true" />
                    ) : res.passed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" aria-hidden="true" />
                    )}
                    <div>
                      <span
                        className={
                          !res
                            ? 'text-[#CBD5E1]'
                            : res.passed
                              ? 'text-emerald-300'
                              : 'text-rose-200'
                        }
                      >
                        {cp.label}
                      </span>
                      {res && !res.passed && (
                        <p className="mt-0.5 text-[11px] text-rose-300/90">{res.errorMessage}</p>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>

            {rewardMessage && (
              <div
                role="status"
                aria-live="polite"
                className="mt-4 rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-200"
              >
                {rewardMessage}
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--kl-border)] pt-3.5">
              <button
                type="button"
                aria-expanded={showHint}
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-1.5 text-xs font-medium text-sky-300 transition-colors hover:border-[var(--kl-border-hover)]"
              >
                <Lightbulb className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{showHint ? 'İpucunu Gizle' : 'İpucu Göster'}</span>
              </button>
              <button
                type="button"
                onClick={handleShowSolution}
                className="text-xs font-medium text-[#94A3B8] underline-offset-4 hover:text-[#F1F5F9] hover:underline"
              >
                Çözümü Uygula
              </button>
            </div>

            {showHint && (
              <pre className="mt-3 overflow-x-auto rounded-lg border border-sky-500/30 bg-sky-500/10 p-3 font-mono text-[11px] leading-relaxed text-sky-100">
                {project.hint}
              </pre>
            )}
          </div>
        </section>

        {/* Right: Code Editor / Concepts / Engine Transfer */}
        <section className="flex flex-col overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--kl-border)] px-4 py-2.5">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--kl-bg)] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('code')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'code'
                    ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kod Editörü</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('concepts')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'concepts'
                    ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Nasıl Çalışır?</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('engines')}
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === 'engines'
                    ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                    : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Oyun Motorları</span>
              </button>
            </div>

            {activeTab === 'code' && (
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Sıfırla</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleRun()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 py-1.5 text-xs font-semibold text-[#052E16] transition-colors hover:bg-emerald-400 whitespace-nowrap"
                >
                  <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                  <span>Çalıştır ve Kontrol Et</span>
                </button>
              </div>
            )}
          </div>

          {activeTab === 'code' && (
            <div className="flex min-h-[540px] flex-1 bg-[var(--kl-bg)]">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="kod-scroll w-11 shrink-0 select-none overflow-hidden border-r border-[var(--kl-border)] bg-[var(--kl-bg)] py-4 pr-2.5 text-right font-mono text-[13px] leading-[1.6] text-[#475569] tabular-nums"
              >
                {Array.from({ length: lineCount }).map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <label htmlFor="gamelab-editor" className="sr-only">
                {project.title} oyun kodu editörü
              </label>
              <textarea
                id="gamelab-editor"
                ref={textareaRef}
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                onScroll={syncScroll}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                autoComplete="off"
                className="kod-scroll min-h-[540px] w-full flex-1 resize-none bg-transparent p-4 font-mono text-[13px] leading-[1.6] text-[#E2E8F0] outline-none"
              />
            </div>
          )}

          {activeTab === 'concepts' && (
            <div className="space-y-5 p-6">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                  Bu Projenin Mantığı
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">{project.summary}</p>
              </div>
              <div className="divide-y divide-[var(--kl-border)] border-t border-[var(--kl-border)]">
                {project.concepts.map((c, idx) => (
                  <div key={c.title} className="py-4">
                    <h4 className="text-sm font-semibold text-[#F1F5F9]">
                      0{idx + 1}. {c.title}
                    </h4>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">{c.detail}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'engines' && (
            <div className="space-y-4 p-6">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                  Gerçek Oyun Motorlarında Aynı Mantık
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#94A3B8]">
                  Burada öğrendiğin her matematik ve oyun mantığı Godot, Unity ve Roblox’ta birebir
                  aynı çalışır — yalnızca yazım biçimi değişir.
                </p>
              </div>

              <div className="space-y-3">
                {project.engineEquivalents.map((item) => (
                  <div
                    key={item.engine}
                    className="overflow-hidden rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)]"
                  >
                    <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-4 py-2">
                      <span className="text-xs font-semibold text-[#E2E8F0]">{item.engine}</span>
                      <button
                        type="button"
                        onClick={() => void handleCopyEngine(item.engine, item.code)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
                      >
                        {copiedEngine === item.engine ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                            <span className="text-emerald-300">Kopyalandı</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Kopyala</span>
                          </>
                        )}
                      </button>
                    </div>
                    <pre className="whitespace-pre-wrap break-words p-4 font-mono text-xs leading-relaxed text-emerald-300">
                      {item.code}
                    </pre>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
