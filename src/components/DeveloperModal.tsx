import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowDown,
  ArrowUp,
  Award,
  BarChart3,
  Clock,
  Crown,
  Download,
  Eye,
  EyeOff,
  Flame,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import type { CourseId, ProgressState } from '../types/curriculum';
import { LEAGUE_TIERS, getCurrentWeekId, getLeagueForXp, getWeekResetCountdown, type LeagueId } from '../utils/leagues';
import { RANK_TIERS, getRankInfo, type RankId } from '../utils/ranks';
import type { SkinState } from '../utils/skins';
import {
  DAY_MS,
  clampTotalXp,
  clampWeeklyXp,
  getEffectiveNow,
  getNextLeagueTargetXp,
  getNextRankTargetXp,
  getOffsetToEndCurrentWeek,
  getPrevLeagueTargetXp,
  getXpForLeagueTier,
  getXpForRankTier,
} from '../utils/devTools';
import type { DevAuthMode } from '../services/devAuthService';
import { RankBadge } from './RankBadge';

interface DeveloperModalProps {
  open: boolean;
  user: User | null;
  authMode: DevAuthMode;
  statusLoading: boolean;
  isDeveloper: boolean;
  progress: ProgressState;
  skin: SkinState;
  activeCourseId: CourseId;
  devTimeOffsetMs: number;
  totalLessonsCount: number;
  onClose: () => void;
  onOpenAccount: () => void;
  onSetupPasscode: (passcode: string) => Promise<void>;
  onUnlock: (passcode: string) => Promise<void>;
  onLock: () => Promise<void>;
  onSetTotalXp: (nextXp: number) => void;
  onSetWeeklyXp: (nextWeeklyXp: number) => void;
  onAdjustStreak: (deltaDays: number) => void;
  onCompleteLessonsCount: (count: number) => void;
  onCompleteActiveCourse: () => void;
  onCompleteAllLessons: () => void;
  onResetProgress: () => void;
  onSetTimeOffsetMs: (offsetMs: number) => void;
  onOpenChampionsLeague: () => void;
  onUnlockChampionRewards: (addWin?: boolean) => void;
  onLockChampionRewards: () => void;
  onCompleteDailyQuests: () => void;
  onResetDailyQuests: () => void;
  onSeedWeeklyChart: () => void;
  onUnlockEverythingBundle: () => void;
  onExportBackup: () => void;
}

type DevTab = 'rank' | 'league' | 'rewards';

export function DeveloperModal({
  open,
  user,
  authMode,
  statusLoading,
  isDeveloper,
  progress,
  skin,
  activeCourseId,
  devTimeOffsetMs,
  totalLessonsCount,
  onClose,
  onOpenAccount,
  onSetupPasscode,
  onUnlock,
  onLock,
  onSetTotalXp,
  onSetWeeklyXp,
  onAdjustStreak,
  onCompleteLessonsCount,
  onCompleteActiveCourse,
  onCompleteAllLessons,
  onResetProgress,
  onSetTimeOffsetMs,
  onOpenChampionsLeague,
  onUnlockChampionRewards,
  onLockChampionRewards,
  onCompleteDailyQuests,
  onResetDailyQuests,
  onSeedWeeklyChart,
  onUnlockEverythingBundle,
  onExportBackup,
}: DeveloperModalProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<DevTab>('rank');
  const [customXp, setCustomXp] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    if (!open) {
      setErrorMsg(null);
      setToastMsg(null);
      setPasscode('');
      setConfirmReset(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const rankInfo = useMemo(() => getRankInfo(progress.xp), [progress.xp]);
  const leagueInfo = useMemo(() => getLeagueForXp(progress.xp), [progress.xp]);
  const effectiveNow = useMemo(() => getEffectiveNow(devTimeOffsetMs), [devTimeOffsetMs]);
  const effectiveWeekId = useMemo(() => getCurrentWeekId(effectiveNow), [effectiveNow]);
  const countdown = useMemo(() => getWeekResetCountdown(effectiveNow), [effectiveNow]);
  const currentWeeklyXp = progress.weeklyXp ?? 0;

  if (!open) return null;

  const flash = (msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => {
      setToastMsg((curr) => (curr === msg ? null : curr));
    }, 2400);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!passcode.trim()) {
      setErrorMsg('Şifre alanını boş bırakma.');
      return;
    }
    setBusy(true);
    try {
      if (authMode === 'unconfigured') {
        await onSetupPasscode(passcode);
        flash('Yönetici şifresi tanımlandı ve geliştirici modu açıldı.');
      } else {
        await onUnlock(passcode);
        flash('Geliştirici modu açıldı.');
      }
      setPasscode('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'İşlem başarısız oldu.');
    } finally {
      setBusy(false);
    }
  };

  const handleApplyCustomXp = () => {
    const parsed = Number(customXp);
    if (!Number.isFinite(parsed) || parsed < 0) return;
    const clamped = clampTotalXp(parsed);
    onSetTotalXp(clamped);
    setCustomXp('');
    flash(`Toplam XP ${clamped.toLocaleString('tr-TR')} olarak ayarlandı.`);
  };

  const offsetDaysRounded = Math.round(devTimeOffsetMs / DAY_MS);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dev-modal-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 shadow-2xl kod-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--kl-border)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                isDeveloper
                  ? 'bg-amber-500/15 text-amber-300 ring-1 ring-amber-400/35'
                  : 'bg-[var(--kl-surface-alt)] text-[#CBD5E1]'
              }`}
            >
              {isDeveloper ? (
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              ) : (
                <KeyRound className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="dev-modal-title"
                  className="truncate font-display text-lg font-bold text-[#F1F5F9]"
                >
                  {isDeveloper ? 'Geliştirici Paneli' : 'Yönetici Erişimi'}
                </h2>
                {isDeveloper && (
                  <span className="rounded-md border border-amber-400/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-300">
                    Geliştirici
                  </span>
                )}
              </div>
              <p className="truncate text-xs text-[#94A3B8]">
                {isDeveloper
                  ? `${user?.displayName || user?.email || 'Aktif hesap'} · Seviye, lig ve süre kontrolleri`
                  : 'Seviye atlama, lig geçişi ve gün kısma araçlarını açmak için doğrula.'}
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

        {/* Body */}
        {!user ? (
          <div className="mt-6 flex flex-col items-center rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-6 py-10 text-center">
            <Lock className="mb-3 h-8 w-8 text-[#94A3B8]" aria-hidden="true" />
            <p className="font-display text-base font-bold text-[#F1F5F9]">
              Önce Hesabına Giriş Yap
            </p>
            <p className="mt-1.5 max-w-[40ch] text-xs leading-relaxed text-[#94A3B8]">
              Geliştirici yetkisi doğrulanmış Google hesabına atanır. Devam etmek için giriş yap.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenAccount();
              }}
              className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[var(--kl-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>Google ile Giriş Yap</span>
            </button>
          </div>
        ) : statusLoading ? (
          <div className="mt-6 flex items-center justify-center gap-2 py-10 text-sm text-[#94A3B8]">
            <Loader2 className="h-4 w-4 animate-spin text-[var(--kl-accent-text)]" aria-hidden="true" />
            <span>Doğrulama durumu kontrol ediliyor...</span>
          </div>
        ) : !isDeveloper ? (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4 text-xs leading-relaxed text-[#CBD5E1]">
              {authMode === 'unconfigured' ? (
                <>
                  Sunucuda henüz bir yönetici şifresi tanımlanmamış. İlk kurulum olarak şimdi bir şifre
                  belirleyebilirsin (en az 6 karakter). Kalıcı olması için ortam ayarlarından{' '}
                  <code className="rounded bg-[var(--kl-surface-alt)] px-1.5 py-0.5 font-mono text-[11px] text-amber-300">
                    DEVELOPER_PASSCODE
                  </code>{' '}
                  değişkenini tanımlayabilirsin.
                </>
              ) : (
                'Şifre doğrulaması yalnızca sunucuda yapılır ve tarayıcı kodlarında saklanmaz.'
              )}
            </div>

            <div>
              <label htmlFor="dev-passcode-input" className="mb-1.5 block text-xs font-medium text-[#CBD5E1]">
                {authMode === 'unconfigured' ? 'Yeni Yönetici Şifresi' : 'Yönetici Şifresi'}
              </label>
              <div className="relative">
                <input
                  id="dev-passcode-input"
                  type={showPasscode ? 'text' : 'password'}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  autoComplete="off"
                  placeholder="Şifreni gir"
                  className="w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3.5 py-2.5 pr-10 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPasscode((v) => !v)}
                  aria-label={showPasscode ? 'Şifreyi gizle' : 'Şifreyi göster'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  {showPasscode ? (
                    <EyeOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Eye className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-amber-400 px-4 py-2.5 text-sm font-bold text-[#141008] transition-colors hover:bg-amber-300 disabled:opacity-60"
            >
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {busy
                  ? 'Doğrulanıyor...'
                  : authMode === 'unconfigured'
                    ? 'Şifreyi Tanımla ve Aç'
                    : 'Geliştirici Modunu Aç'}
              </span>
            </button>
          </form>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Live summary strip */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3">
                <p className="text-[11px] text-[#94A3B8]">Toplam XP</p>
                <p className="mt-0.5 font-mono text-sm font-bold tabular-nums text-[#F1F5F9]">
                  {progress.xp.toLocaleString('tr-TR')}
                </p>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3">
                <RankBadge rankId={rankInfo.tier.id} size="sm" />
                <div className="min-w-0">
                  <p className="text-[11px] text-[#94A3B8]">Rank</p>
                  <p className="truncate text-xs font-bold text-[#F1F5F9]">{rankInfo.displayName}</p>
                </div>
              </div>
              <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3">
                <p className="text-[11px] text-[#94A3B8]">Aktif Lig</p>
                <p className="truncate text-xs font-bold" style={{ color: leagueInfo.tier.accentHex }}>
                  {leagueInfo.tier.name}
                </p>
              </div>
              <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3">
                <p className="text-[11px] text-[#94A3B8]">Lig Sayacı</p>
                <p className="font-mono text-xs font-bold tabular-nums text-amber-300">
                  {countdown.formatted}
                </p>
              </div>
            </div>

            <div className="rounded-xl border border-amber-400/30 bg-amber-500/10 px-3.5 py-2.5 text-[11px] leading-relaxed text-amber-200">
              <strong className="font-semibold text-amber-100">Geçici Deneme Modu:</strong>{' '}
              Burada yaptığın değişiklikler yerel kayda, bulut hesabına veya diğer oyuncuların
              liglerine yazılmaz. Çıkış yaptığında ya da sayfayı yenilediğinde tüm değişiklikler
              otomatik olarak geri alınır.
            </div>

            {toastMsg && (
              <div className="rounded-lg border border-emerald-500/35 bg-emerald-500/10 px-3 py-2 text-xs font-medium text-emerald-300">
                {toastMsg}
              </div>
            )}

            {/* Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('rank')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'rank'
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
                  <span>Seviye & Rank</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('league')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'league'
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Lig & Süre</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('rewards')}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'rewards'
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span>Ödüller</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  void onLock();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 transition-colors hover:bg-rose-500/20"
              >
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Çık ve Geri Al</span>
              </button>
            </div>

            {activeTab === 'rank' && (
              <div className="space-y-4">
                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#F1F5F9]">XP ve Seviye Atlama</h3>
                    <button
                      type="button"
                      onClick={() => {
                        const next = getNextRankTargetXp(progress.xp);
                        onSetTotalXp(next);
                        flash(`Rank atlandı: ${getRankInfo(next).displayName}`);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg bg-[var(--kl-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] hover:opacity-90"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sonraki Ranka Atla</span>
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {[100, 500, 2500, 10000].map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          const next = clampTotalXp(progress.xp + amount);
                          onSetTotalXp(next);
                          flash(`+${amount.toLocaleString('tr-TR')} XP eklendi.`);
                        }}
                        className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 font-mono text-xs font-semibold text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
                      >
                        +{amount.toLocaleString('tr-TR')} XP
                      </button>
                    ))}
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={1000000}
                      value={customXp}
                      onChange={(e) => setCustomXp(e.target.value)}
                      placeholder="Özel XP değeri (ör. 25000)"
                      className="flex-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 font-mono text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCustomXp}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface-alt)] px-3 py-1.5 text-xs font-semibold text-[#F1F5F9] hover:border-[var(--kl-border-hover)]"
                    >
                      Uygula
                    </button>
                  </div>
                </section>

                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <h3 className="text-xs font-semibold text-[#F1F5F9]">Direkt Rank Seç</h3>
                  <div className="mt-3 grid grid-cols-3 gap-2">
                    {RANK_TIERS.map((tier) => {
                      const active = rankInfo.tier.id === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => {
                            const target = getXpForRankTier(tier.id as RankId);
                            onSetTotalXp(target);
                            flash(`Rank ${tier.name} olarak ayarlandı.`);
                          }}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs font-medium transition-colors ${
                            active
                              ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                              : 'border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#CBD5E1] hover:border-[var(--kl-border-hover)]'
                          }`}
                        >
                          <RankBadge rankId={tier.id} size="sm" />
                          <span className="truncate">{tier.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <h3 className="text-xs font-semibold text-[#F1F5F9]">
                    Ders ve Seri ({progress.completedIds.length} / {totalLessonsCount} · {progress.streak} gün)
                  </h3>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteLessonsCount(1);
                        flash('1 sonraki ders tamamlandı.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      +1 Ders
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteLessonsCount(10);
                        flash('10 sonraki ders tamamlandı.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      +10 Ders
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteActiveCourse();
                        flash(`${activeCourseId} kursundaki dersler tamamlandı.`);
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      Aktif Kursu Bitir
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteAllLessons();
                        flash('Tüm 810 ders tamamlandı.');
                      }}
                      className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                    >
                      810 Dersi Aç
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAdjustStreak(1);
                        flash('+1 gün seri eklendi.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-amber-300 hover:border-[var(--kl-border-hover)]"
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+1 Seri</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onAdjustStreak(7);
                        flash('+7 gün seri eklendi.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-amber-300 hover:border-[var(--kl-border-hover)]"
                    >
                      <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>+7 Seri</span>
                    </button>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'league' && (
              <div className="space-y-4">
                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-semibold text-[#F1F5F9]">Lig Atlama / Düşme</h3>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const target = getPrevLeagueTargetXp(progress.xp);
                          onSetTotalXp(target);
                          flash(`Lig: ${getLeagueForXp(target).tier.name}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                      >
                        <ArrowDown className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                        <span>Alt Lig</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const target = getNextLeagueTargetXp(progress.xp);
                          onSetTotalXp(target);
                          flash(`Lig atlandı: ${getLeagueForXp(target).tier.name}`);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[var(--kl-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] hover:opacity-90"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Üst Lige Atla</span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {LEAGUE_TIERS.map((tier) => {
                      const active = leagueInfo.tier.id === tier.id;
                      return (
                        <button
                          key={tier.id}
                          type="button"
                          onClick={() => {
                            const target = getXpForLeagueTier(tier.id as LeagueId);
                            onSetTotalXp(target);
                            flash(`Lig ${tier.name} olarak ayarlandı.`);
                          }}
                          className={`rounded-lg border px-2 py-2 text-center text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                              : 'border-[var(--kl-border)] bg-[var(--kl-surface)] text-[#CBD5E1] hover:border-[var(--kl-border-hover)]'
                          }`}
                        >
                          <span style={{ color: active ? tier.accentHex : undefined }}>
                            {tier.name.replace(' Ligi', '')}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenChampionsLeague();
                    }}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                  >
                    <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Şampiyonlar Ligi Ekranını Aç</span>
                  </button>
                </section>

                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
                        <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        <span>Ligde Gün Kısma</span>
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                        Aktif dönem: <span className="font-mono text-[#CBD5E1]">{effectiveWeekId}</span> · Kalan:{' '}
                        <span className="font-mono font-semibold text-amber-300">{countdown.formatted}</span>
                        {offsetDaysRounded !== 0 && (
                          <span className="ml-1.5 text-[#64748B]">
                            ({offsetDaysRounded > 0 ? `+${offsetDaysRounded}` : offsetDaysRounded} gün kaydırıldı)
                          </span>
                        )}
                      </p>
                    </div>
                    {devTimeOffsetMs !== 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          onSetTimeOffsetMs(0);
                          flash('Lig sayacı gerçek zamana döndü.');
                        }}
                        className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                      >
                        Gerçek Zamana Dön
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap gap-2">
                    {[1, 3, 6].map((days) => (
                      <button
                        key={days}
                        type="button"
                        onClick={() => {
                          onSetTimeOffsetMs(devTimeOffsetMs + days * DAY_MS);
                          flash(`Lig süresinden ${days} gün kısıldı.`);
                        }}
                        className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-semibold text-[#CBD5E1] hover:border-amber-400/40 hover:text-amber-300"
                      >
                        -{days} Gün
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        onSetTimeOffsetMs(getOffsetToEndCurrentWeek(new Date()));
                        flash('Dönem bitişine alındı (0g 0s 0dk).');
                      }}
                      className="rounded-lg border border-amber-400/40 bg-amber-500/15 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/25"
                    >
                      Dönemi Hemen Bitir
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSetTimeOffsetMs(devTimeOffsetMs + 7 * DAY_MS);
                        flash('Bir sonraki haftaya geçildi.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      +1 Hafta İleri
                    </button>
                  </div>
                </section>

                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-semibold text-[#F1F5F9]">Haftalık XP</h3>
                    <span className="font-mono text-xs font-bold tabular-nums text-[var(--kl-accent-text)]">
                      {currentWeeklyXp.toLocaleString('tr-TR')} XP
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {[250, 1000, 5000].map((amount) => (
                      <button
                        key={amount}
                        type="button"
                        onClick={() => {
                          const next = clampWeeklyXp(currentWeeklyXp + amount);
                          onSetWeeklyXp(next);
                          flash(`Haftalık XP +${amount.toLocaleString('tr-TR')} arttı.`);
                        }}
                        className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 font-mono text-xs font-semibold text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
                      >
                        +{amount.toLocaleString('tr-TR')}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => {
                        onSetWeeklyXp(0);
                        flash('Haftalık XP sıfırlandı.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
                    >
                      Sıfırla
                    </button>
                  </div>
                </section>
              </div>
            )}

            {activeTab === 'rewards' && (
              <div className="space-y-4">
                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-semibold text-[#F1F5F9]">
                        Şampiyonlar Ligi Ödülleri (6 Parça)
                      </h3>
                      <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                        Durum: {skin.championUnlocked ? 'Açık' : 'Kilitli'} · Şampiyonluk:{' '}
                        {skin.championWins}
                      </p>
                    </div>
                    <Award className="h-5 w-5 text-amber-300 shrink-0" aria-hidden="true" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockChampionRewards(false);
                        flash('6 özel şampiyonluk ödülü açıldı.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1.5 text-xs font-bold text-[#141008] hover:bg-amber-300"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Tüm Ödülleri Aç</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockChampionRewards(true);
                        flash('+1 şampiyonluk eklendi.');
                      }}
                      className="rounded-lg border border-amber-400/35 bg-amber-500/10 px-3 py-1.5 text-xs font-semibold text-amber-300 hover:bg-amber-500/20"
                    >
                      +1 Şampiyonluk
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onLockChampionRewards();
                        flash('Özel ödüller tekrar kilitlendi.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      Ödülleri Kilitle
                    </button>
                  </div>
                </section>

                <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <h3 className="text-xs font-semibold text-[#F1F5F9]">Hızlı Test Araçları</h3>
                      <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                        Günlük görevleri, 7 günlük grafiği, başarımları ve yedeği tek tıkla test et.
                      </p>
                    </div>
                    <BarChart3 className="h-4 w-4 text-[var(--kl-accent-text)] shrink-0" aria-hidden="true" />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        onUnlockEverythingBundle();
                        flash('Radyant, Elmas, 810 ders, 30 gün seri ve 6 ödül açıldı.');
                      }}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--kl-accent)] px-3 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] hover:opacity-90"
                    >
                      <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Her Şeyi Aç (Tam Paket)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onCompleteDailyQuests();
                        flash('Bugünkü tüm görevler tamamlandı.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      Günlük Görevleri Tamamla
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onResetDailyQuests();
                        flash('Bugünkü görevler sıfırlandı.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      Görevleri Sıfırla
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onSeedWeeklyChart();
                        flash('Son 7 günlük örnek çalışma grafiği dolduruldu.');
                      }}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-sky-300 hover:border-[var(--kl-border-hover)]"
                    >
                      7 Gün Grafiği Doldur
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onExportBackup();
                        flash('JSON yedeği indirildi.');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>JSON Yedek İndir</span>
                    </button>
                  </div>
                </section>

                <section className="rounded-xl border border-rose-500/25 bg-[var(--kl-bg)] p-4">
                  <h3 className="text-xs font-semibold text-rose-300">İlerlemeyi Sıfırla</h3>
                  <p className="mt-1 text-[11px] text-[#94A3B8]">
                    XP, seri ve tamamlanan dersleri sıfırdan test etmek için kullanabilirsin.
                  </p>
                  <div className="mt-3">
                    {!confirmReset ? (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/35 bg-rose-500/10 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>İlerlemeyi Sıfırla</span>
                      </button>
                    ) : (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            onResetProgress();
                            setConfirmReset(false);
                            flash('Tüm ilerleme sıfırlandı.');
                          }}
                          className="rounded-lg bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-400"
                        >
                          Evet, Sıfırla
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1]"
                        >
                          Vazgeç
                        </button>
                      </div>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
