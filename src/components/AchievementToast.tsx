import { Award, X } from 'lucide-react';
import type { AchievementDef } from '../utils/achievements';
import { TRANSLATIONS, type LocaleId } from '../utils/i18n';

interface AchievementToastProps {
  achievement: AchievementDef | null;
  locale: LocaleId;
  onDismiss: () => void;
  onOpenProgress: () => void;
}

export function AchievementToast({
  achievement,
  locale,
  onDismiss,
  onOpenProgress,
}: AchievementToastProps) {
  if (!achievement) return null;
  const t = TRANSLATIONS[locale].toast;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 w-[min(340px,calc(100vw-2.5rem))] rounded-xl border border-amber-400/45 bg-[var(--kl-surface)] p-4 shadow-2xl"
    >
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35">
          <Award className="h-5 w-5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-300">
            {t.unlocked}
          </p>
          <p className="truncate font-display text-sm font-bold text-[#F1F5F9]">
            {achievement.title}
          </p>
          <p className="mt-0.5 text-xs text-[#94A3B8]">{achievement.description}</p>
          <div className="mt-2.5 flex items-center gap-3">
            <span className="font-mono text-xs font-semibold text-emerald-300">
              +{achievement.rewardXp} {t.rewardReady}
            </span>
            <button
              type="button"
              onClick={() => {
                onDismiss();
                onOpenProgress();
              }}
              className="text-xs font-semibold text-[var(--kl-accent-text)] hover:underline"
            >
              {t.claimBtn}
            </button>
          </div>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Close"
          className="rounded-md p-1 text-[#64748B] hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
