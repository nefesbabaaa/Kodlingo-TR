import type { GameProject } from '../data/gameProjects';

export const GAME_LAB_STORAGE_KEY = 'kodlingo_gamelab_v1';

export interface GameLabState {
  completedProjectIds: string[];
  savedCode: Record<string, string>;
}

export interface GameCheckpointResult {
  id: string;
  label: string;
  passed: boolean;
  errorMessage: string;
}

export interface GameCheckSummary {
  passedAll: boolean;
  passedCount: number;
  totalCount: number;
  items: GameCheckpointResult[];
}

export function createInitialGameLabState(): GameLabState {
  return {
    completedProjectIds: [],
    savedCode: {},
  };
}

export function loadGameLabState(): GameLabState {
  if (typeof window === 'undefined') return createInitialGameLabState();
  try {
    const raw = window.localStorage.getItem(GAME_LAB_STORAGE_KEY);
    if (!raw) return createInitialGameLabState();
    const parsed = JSON.parse(raw) as Partial<GameLabState>;
    return {
      completedProjectIds: Array.isArray(parsed.completedProjectIds)
        ? parsed.completedProjectIds.filter((id): id is string => typeof id === 'string')
        : [],
      savedCode:
        parsed.savedCode && typeof parsed.savedCode === 'object'
          ? Object.fromEntries(
              Object.entries(parsed.savedCode).filter(
                (entry): entry is [string, string] =>
                  typeof entry[0] === 'string' && typeof entry[1] === 'string',
              ),
            )
          : {},
    };
  } catch {
    return createInitialGameLabState();
  }
}

export function saveGameLabState(state: GameLabState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(GAME_LAB_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota / privacy errors
  }
}

export function checkGameProjectCode(project: GameProject, code: string): GameCheckSummary {
  const items: GameCheckpointResult[] = project.checkpoints.map((cp) => {
    let passed = false;
    try {
      const regex = new RegExp(cp.pattern, cp.flags ?? 'm');
      passed = regex.test(code);
    } catch {
      passed = false;
    }
    return {
      id: cp.id,
      label: cp.label,
      passed,
      errorMessage: cp.errorMessage,
    };
  });
  const passedCount = items.filter((i) => i.passed).length;
  return {
    passedAll: items.length > 0 && passedCount === items.length,
    passedCount,
    totalCount: items.length,
    items,
  };
}

function escapeHtmlText(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeInlineScript(code: string): string {
  return code.replace(/<\/script/gi, '<\\/script');
}

/**
 * Generates a complete, standalone HTML5 Canvas game file that runs safely
 * inside a sandboxed iframe (`sandbox="allow-scripts"`) AND can be downloaded
 * directly by learners as a playable `.html` game.
 */
export function buildGameHtmlDocument(
  userCode: string,
  options: { width: number; height: number; title: string; standalone?: boolean },
): string {
  const safeTitle = escapeHtmlText(options.title);
  const safeCode = escapeInlineScript(userCode);
  const width = Math.max(320, Math.min(1200, Math.floor(options.width)));
  const height = Math.max(240, Math.min(900, Math.floor(options.height)));
  const headingHtml = options.standalone
    ? `<header style="text-align:center;margin-bottom:12px;font-family:system-ui,sans-serif;color:#e2e8f0;"><h1 style="margin:0;font-size:18px;">${safeTitle}</h1><p style="margin:4px 0 0;font-size:12px;color:#94a3b8;">KodLingo Oyun Atölyesi ile oluşturuldu</p></header>`
    : '';

  return `<!doctype html>
<html lang="tr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>${safeTitle}</title>
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    background: #050d15;
    color: #e2e8f0;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    overflow: hidden;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
  }
  canvas {
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    display: block;
    border-radius: 10px;
    border: 1px solid #1e293b;
    background: #071521;
    outline: none;
  }
  #err {
    display: none;
    position: fixed;
    inset: 12px;
    background: rgba(15, 23, 42, 0.96);
    border: 1px solid rgba(244, 63, 94, 0.5);
    border-radius: 10px;
    padding: 16px;
    color: #fda4af;
    font-size: 13px;
    line-height: 1.5;
    white-space: pre-wrap;
    overflow: auto;
  }
</style>
</head>
<body>
${headingHtml}
<canvas id="game" width="${width}" height="${height}" tabindex="0"></canvas>
<div id="err"></div>
<script>
(function () {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const errBox = document.getElementById('err');
  const W = canvas.width;
  const H = canvas.height;
  const pressed = new Set();

  function showError(err) {
    errBox.style.display = 'block';
    errBox.textContent = 'Kod Hatası:\\n' + (err && err.message ? err.message : String(err));
  }

  function tus(code) {
    return pressed.has(code);
  }

  window.addEventListener('keydown', function (e) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    pressed.add(e.code);
  });
  window.addEventListener('keyup', function (e) {
    pressed.delete(e.code);
  });
  window.addEventListener('blur', function () {
    pressed.clear();
  });
  canvas.addEventListener('pointerdown', function () {
    canvas.focus();
  });

  let userUpdate = null;
  let userDraw = null;

  try {
    ${safeCode}
    if (typeof update === 'function') userUpdate = update;
    if (typeof draw === 'function') userDraw = draw;
  } catch (err) {
    showError(err);
    return;
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
    last = now;
    try {
      if (userUpdate) userUpdate(dt);
      if (userDraw) userDraw();
    } catch (err) {
      showError(err);
      return;
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
</script>
</body>
</html>`;
}

export function downloadStandaloneGameHtml(project: GameProject, userCode: string): void {
  const html = buildGameHtmlDocument(userCode, {
    width: project.canvasWidth,
    height: project.canvasHeight,
    title: `KodLingo — ${project.shortTitle}`,
    standalone: true,
  });
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kodlingo-${project.id}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
