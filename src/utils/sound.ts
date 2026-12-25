export const SOUND_STORAGE_KEY = 'kodlingo_sound_v1';

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtor();
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {
      // Ignore autoplay restrictions
    });
  }
  return sharedAudioCtx;
}

export function loadSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY);
    if (raw === null) return true;
    return raw === '1' || raw === 'true';
  } catch {
    return true;
  }
}

export function saveSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? '1' : '0');
  } catch {
    // Ignore storage errors
  }
}

function playTone(
  ctx: AudioContext,
  freq: number,
  startOffsetSec: number,
  durationSec: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime + startOffsetSec);

  gain.gain.setValueAtTime(0.0001, ctx.currentTime + startOffsetSec);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + startOffsetSec + 0.015);
  gain.gain.exponentialRampToValueAtTime(
    0.0001,
    ctx.currentTime + startOffsetSec + durationSec,
  );

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + startOffsetSec);
  osc.stop(ctx.currentTime + startOffsetSec + durationSec + 0.02);
}

export function playSuccessSound(): void {
  if (!loadSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.14, 0.07, 'triangle'); // C5
  playTone(ctx, 659.25, 0.08, 0.18, 0.07, 'triangle'); // E5
  playTone(ctx, 783.99, 0.16, 0.24, 0.06, 'sine'); // G5
}

export function playErrorSound(): void {
  if (!loadSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 220, 0, 0.12, 0.05, 'triangle');
  playTone(ctx, 185, 0.09, 0.16, 0.045, 'triangle');
}

export function playRankUpSound(): void {
  if (!loadSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 523.25, 0, 0.16, 0.07, 'triangle'); // C5
  playTone(ctx, 659.25, 0.09, 0.16, 0.07, 'triangle'); // E5
  playTone(ctx, 783.99, 0.18, 0.16, 0.07, 'triangle'); // G5
  playTone(ctx, 1046.5, 0.28, 0.36, 0.08, 'sine'); // C6
}

export function playClaimSound(): void {
  if (!loadSoundEnabled()) return;
  const ctx = getAudioContext();
  if (!ctx) return;
  playTone(ctx, 587.33, 0, 0.11, 0.06, 'sine'); // D5
  playTone(ctx, 880, 0.08, 0.22, 0.07, 'triangle'); // A5
}
