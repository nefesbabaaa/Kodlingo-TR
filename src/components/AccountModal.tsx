import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Trophy,
  UserRound,
  X,
} from 'lucide-react';
import { COURSE_MAP } from '../data/curriculum';
import { getCountryJersey } from '../data/countryJerseys';
import type { CourseId } from '../types/curriculum';
import { getRankInfo } from '../utils/ranks';
import type { SkinState } from '../utils/skins';
import { CountryFlag, OwlMascot } from './OwlMascot';
import { RankBadge } from './RankBadge';

export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';

interface AccountModalProps {
  open: boolean;
  user: User | null;
  authReady: boolean;
  syncStatus: SyncStatus;
  syncError: string | null;
  completedCount: number;
  xp: number;
  skin: SkinState;
  isDeveloper?: boolean;
  lastCourseId?: CourseId;
  lastLessonId?: string;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSyncNow: () => Promise<void>;
  onResumeLesson: () => void;
  onOpenDeveloper?: () => void;
  onClose: () => void;
}

export function AccountModal({
  open,
  user,
  authReady,
  syncStatus,
  syncError,
  completedCount,
  xp,
  skin,
  isDeveloper = false,
  lastCourseId,
  lastLessonId,
  onSignIn,
  onSignOut,
  onSyncNow,
  onResumeLesson,
  onOpenDeveloper,
  onClose,
}: AccountModalProps) {
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const initials = (user?.displayName || user?.email || 'K')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');

  const lastCourseTitle =
    lastCourseId && COURSE_MAP[lastCourseId] ? COURSE_MAP[lastCourseId].title : 'Python Kursu';
  const rankInfo = getRankInfo(xp);
  const country = getCountryJersey(skin.countryCode);

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await onSignIn();
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await onSignOut();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="account-modal-title"
        className="w-full max-w-md rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={user.displayName ?? 'Hesap fotoğrafı'}
                referrerPolicy="no-referrer"
                className="h-10 w-10 rounded-full border border-[var(--kl-border-hover)] object-cover shrink-0"
              />
            ) : (
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--kl-surface-alt)] text-sm font-semibold text-[var(--kl-accent-text)]">
                {user ? initials || <UserRound className="h-5 w-5" aria-hidden="true" /> : <UserRound className="h-5 w-5" aria-hidden="true" />}
              </span>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="account-modal-title"
                  className="truncate font-display text-lg font-bold text-[#F1F5F9]"
                >
                  {user ? user.displayName || 'KodLingo Hesabı' : 'Hesabınla Devam Et'}
                </h2>
                {isDeveloper && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-md border border-amber-400/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                    <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                    <span>Geliştirici</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-[#94A3B8]">
                {user
                  ? user.email || 'Google hesabı bağlı'
                  : 'İlerlemeni buluta kaydet, istediğin cihazda sürdür.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Equipped skin preview card */}
        <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <OwlMascot
              hatId={skin.hatId}
              outfitId={skin.outfitId}
              themeId={skin.themeId}
              countryCode={skin.countryCode}
              size="sm"
            />
            <div className="min-w-0">
              <p className="text-[11px] text-[#94A3B8]">Aktif Görünüm</p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm font-semibold text-[#F1F5F9]">
                <CountryFlag code={country.code} className="h-3.5 w-5 shrink-0" />
                <span className="truncate">{country.name}</span>
              </p>
              {skin.championWins > 0 && (
                <p className="mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-300">
                  <Trophy className="h-3 w-3" aria-hidden="true" />
                  <span>Şampiyon ×{skin.championWins}</span>
                </p>
              )}
            </div>
          </div>
          <RankBadge rankId={rankInfo.tier.id} size="sm" />
        </div>

        <div className="mt-4 space-y-4">
          {!authReady ? (
            <div className="flex items-center justify-center gap-2 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-6 text-sm text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[var(--kl-accent-text)]" aria-hidden="true" />
              <span>Hesap durumu kontrol ediliyor...</span>
            </div>
          ) : !user ? (
            <>
              <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4 text-xs leading-relaxed text-[#CBD5E1]">
                Google hesabınla giriş yaptığında yerel XP, günlük seri, tamamlanan dersler ve açık kod taslakların hesabına aktarılır.
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={handleSignIn}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--kl-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-60"
              >
                {busy ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                )}
                <span>{busy ? 'Giriş yapılıyor...' : 'Google ile Giriş Yap'}</span>
              </button>
              <p className="text-center text-[11px] text-[#64748B]">
                Giriş yapmadan da misafir olarak tüm 810 derse tarayıcı hafızasıyla erişebilirsin.
              </p>
            </>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-3">
                <div className="flex items-center gap-3 min-w-0">
                  <RankBadge rankId={rankInfo.tier.id} size="md" />
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#94A3B8]">
                      Aktif Rank · {rankInfo.tier.englishName}
                    </p>
                    <p
                      className="truncate font-display text-base font-bold"
                      style={{ color: rankInfo.tier.accentHex }}
                    >
                      {rankInfo.displayName}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-xs tabular-nums text-[#94A3B8] whitespace-nowrap shrink-0">
                  {rankInfo.isMaxRank ? 'Zirve' : `${rankInfo.xpRemaining} XP kaldı`}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                  <p className="text-[11px] text-[#94A3B8]">Kayıtlı İlerleme</p>
                  <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[#F1F5F9]">
                    {completedCount} ders · {xp} XP
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                  <p className="text-[11px] text-[#94A3B8]">Bulut Durumu</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--kl-accent-text)]">
                    {syncStatus === 'syncing' ? (
                      <>
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                        <span className="text-[#CBD5E1]">Kaydediliyor...</span>
                      </>
                    ) : syncStatus === 'error' ? (
                      <>
                        <Cloud className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        <span className="text-amber-300">Tekrar dene</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Eşitlendi</span>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {lastLessonId && (
                <div className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-3">
                  <div className="min-w-0">
                    <p className="text-[11px] text-[#94A3B8]">Son Kaldığın Ders</p>
                    <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                      {lastCourseTitle}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onResumeLesson();
                    }}
                    className="rounded-lg bg-[var(--kl-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 whitespace-nowrap shrink-0"
                  >
                    Devam Et
                  </button>
                </div>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={busy || syncStatus === 'syncing'}
                  onClick={() => {
                    void onSyncNow();
                  }}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] disabled:opacity-50"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Şimdi Eşitle</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleSignOut}
                  className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20 disabled:opacity-50"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Çıkış Yap</span>
                </button>
              </div>
            </>
          )}

          {syncError && (
            <p className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              {syncError}
            </p>
          )}

          {onOpenDeveloper && (
            <div className="border-t border-[var(--kl-border)] pt-3">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenDeveloper();
                }}
                className={`inline-flex w-full items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-xs font-medium transition-colors ${
                  isDeveloper
                    ? 'border-amber-400/40 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20'
                    : 'border-[var(--kl-border)] bg-[var(--kl-bg)] text-[#94A3B8] hover:border-[var(--kl-border-hover)] hover:text-[#CBD5E1]'
                }`}
              >
                {isDeveloper ? (
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{isDeveloper ? 'Geliştirici Panelini Aç' : 'Yönetici Girişi'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
