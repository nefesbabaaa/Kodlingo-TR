export const DAILY_GOAL_STORAGE_KEY = 'kodlingo_goal_v1';
export const EDITOR_FONT_STORAGE_KEY = 'kodlingo_editor_font_v1';

export interface DailyGoalOption {
  xp: number;
  label: string;
}

export const DAILY_GOAL_OPTIONS: DailyGoalOption[] = [
  { xp: 50, label: 'Rahat' },
  { xp: 150, label: 'Normal' },
  { xp: 300, label: 'Yoğun' },
  { xp: 500, label: 'Efsane' },
];

export function loadDailyGoalXp(): number {
  if (typeof window === 'undefined') return 150;
  try {
    const raw = Number(window.localStorage.getItem(DAILY_GOAL_STORAGE_KEY));
    if (DAILY_GOAL_OPTIONS.some((o) => o.xp === raw)) return raw;
    return 150;
  } catch {
    return 150;
  }
}

export function saveDailyGoalXp(xp: number): void {
  if (typeof window === 'undefined') return;
  if (!DAILY_GOAL_OPTIONS.some((o) => o.xp === xp)) return;
  try {
    window.localStorage.setItem(DAILY_GOAL_STORAGE_KEY, String(xp));
  } catch {
    // Ignore storage errors
  }
}

export function loadEditorFontSize(): number {
  if (typeof window === 'undefined') return 13;
  try {
    const raw = Number(window.localStorage.getItem(EDITOR_FONT_STORAGE_KEY));
    if (Number.isFinite(raw) && raw >= 12 && raw <= 20) return Math.round(raw);
    return 13;
  } catch {
    return 13;
  }
}

export function saveEditorFontSize(size: number): void {
  if (typeof window === 'undefined') return;
  const clamped = Math.max(12, Math.min(20, Math.round(size)));
  try {
    window.localStorage.setItem(EDITOR_FONT_STORAGE_KEY, String(clamped));
  } catch {
    // Ignore storage errors
  }
}
