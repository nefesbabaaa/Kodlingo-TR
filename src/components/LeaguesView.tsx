import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowDownRight,
  ArrowUpRight,
  Clock,
  Crown,
  Lock,
  RefreshCw,
  Shirt,
  Trophy,
  UserRound,
} from 'lucide-react';
import type { ProgressState } from '../types/curriculum';
import {
  LEAGUE_TIERS,
  getCurrentWeekId,
  getLeagueForXp,
  getWeekResetCountdown,
  getZoneBoundaries,
  getZoneForPosition,
  sortLeagueEntries,
  type LeagueEntry,
  type LeagueId,
  type LeagueTier,
  type LeagueZone,
} from '../utils/leagues';
import {
  CHAMPIONS_MAX_FROM_DIAMOND,
  CHAMPIONS_MAX_FROM_HIGH_RANK,
  getPreviousWeekId,
  type ChampionsRoster,
} from '../utils/championsLeague';
import { getCountryJersey } from '../data/countryJerseys';
import { getEffectiveNow } from '../utils/devTools';
import { getRankInfo } from '../utils/ranks';
import type { SkinState } from '../utils/skins';
import { loadChampionsLeagueRoster, loadLeagueEntries } from '../services/leagueService';
import { RankBadge } from './RankBadge';
import { CountryFlag, OwlMascot } from './OwlMascot';

interface LeaguesViewProps {
  progress: ProgressState;
  user: User | null;
  skin: SkinState;
  devTimeOffsetMs?: number;
  initialMode?: 'regular' | 'champions';
  onBackToHub: () => void;
  onOpenAccount: () => void;
  onStartLesson: () => void;
  onOpenSkins: () => void;
  onClaimChampionRewards: (weekId: string) => void;
}

function LeagueGemIcon({
  tier,
  size = 'md',
  locked = false,
}: {
  tier: LeagueTier;
  size?: 'sm' | 'md' | 'lg';
  locked?: boolean;
}) {
  const dim = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-16 w-16' : 'h-11 w-11';
  const gradId = `league-grad-${tier.id}-${size}`;
  const shineId = `league-shine-${tier.id}-${size}`;

  return (
    <svg
      viewBox="0 0 64 64"
      className={`${dim} shrink-0 ${locked ? 'opacity-40 grayscale' : ''}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={tier.accentHex} />
          <stop offset="100%" stopColor={tier.secondaryHex} />
        </linearGradient>
        <linearGradient id={shineId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.45" />
          <stop offset="55%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 L54 13 V31 C54 45 43.5 55.2 32 60 C20.5 55.2 10 45 10 31 V13 Z"
        fill="#0F141D"
        stroke={tier.accentHex}
        strokeWidth="2.5"
        strokeOpacity={locked ? '0.35' : '0.85'}
      />
      <path
        d="M32 9.5 L49 16.5 V30.5 C49 41.5 40.8 49.8 32 54 C23.2 49.8 15 41.5 15 30.5 V16.5 Z"
        fill={`url(#${gradId})`}
      />
      <path
        d="M32 9.5 L49 16.5 V30.5 C49 34 48 37.2 46.5 40 L32 28 L17.5 40 C16 37.2 15 34 15 30.5 V16.5 Z"
        fill={`url(#${shineId})`}
      />
      <path
        d="M32 19 L42 30.5 L32 42 L22 30.5 Z"
        fill="#071521"
        fillOpacity="0.28"
        stroke="#FFFFFF"
        strokeOpacity="0.65"
        strokeWidth="1.5"
      />
      <path d="M32 23.5 L37.5 30.5 L32 37.5 L26.5 30.5 Z" fill="#FFFFFF" fillOpacity="0.9" />
    </svg>
  );
}

const ZONE_META: Record<LeagueZone, { label: string; textClass: string; rowClass: string }> = {
  promotion: {
    label: 'Yükselme',
    textClass: 'text-emerald-400',
    rowClass: 'bg-emerald-500/[0.04]',
  },
  safe: {
    label: 'Güvenli',
    textClass: 'text-[#64748B]',
    rowClass: '',
  },
  relegation: {
    label: 'Düşme',
    textClass: 'text-rose-400',
    rowClass: 'bg-rose-500/[0.04]',
  },
};

export function LeaguesView({
  progress,
  user,
  skin,
  devTimeOffsetMs = 0,
  initialMode = 'regular',
  onBackToHub,
  onOpenAccount,
  onStartLesson,
  onOpenSkins,
  onClaimChampionRewards,
}: LeaguesViewProps) {
  const userLeague = useMemo(() => getLeagueForXp(progress.xp), [progress.xp]);
  const userRank = useMemo(() => getRankInfo(progress.xp), [progress.xp]);
  const userCountry = useMemo(() => getCountryJersey(skin.countryCode), [skin.countryCode]);
  const effectiveNow = useMemo(() => getEffectiveNow(devTimeOffsetMs), [devTimeOffsetMs]);
  const currentWeekId = useMemo(() => getCurrentWeekId(effectiveNow), [effectiveNow]);
  const previousWeekId = useMemo(() => getPreviousWeekId(effectiveNow), [effectiveNow]);
  const localWeeklyXp = progress.weekId === currentWeekId ? progress.weeklyXp ?? 0 : 0;

  const [mode, setMode] = useState<'regular' | 'champions'>(initialMode);
  const [selectedLeagueId, setSelectedLeagueId] = useState<LeagueId>(userLeague.tier.id);
  const [entries, setEntries] = useState<LeagueEntry[]>([]);
  const [championsRoster, setChampionsRoster] = useState<ChampionsRoster>({
    diamondSlots: [],
    rankSlots: [],
    combined: [],
  });
  const [claimableWeekId, setClaimableWeekId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [countdown, setCountdown] = useState(() =>
    getWeekResetCountdown(getEffectiveNow(devTimeOffsetMs)),
  );

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    setCountdown(getWeekResetCountdown(getEffectiveNow(devTimeOffsetMs)));
    const id = window.setInterval(() => {
      setCountdown(getWeekResetCountdown(getEffectiveNow(devTimeOffsetMs)));
    }, 30_000);
    return () => window.clearInterval(id);
  }, [devTimeOffsetMs]);

  useEffect(() => {
    if (!user) {
      setEntries([]);
      setChampionsRoster({ diamondSlots: [], rankSlots: [], combined: [] });
      setClaimableWeekId(null);
      setLoading(false);
      setErrorMsg(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setErrorMsg(null);

    if (mode === 'regular') {
      void loadLeagueEntries(selectedLeagueId, currentWeekId)
        .then((rows) => {
          if (cancelled) return;
          setEntries(rows);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setErrorMsg('Haftalık sıralama şu anda yüklenemedi. Biraz sonra tekrar dene.');
          setLoading(false);
        });
    } else {
      void Promise.all([
        loadChampionsLeagueRoster(currentWeekId),
        loadChampionsLeagueRoster(previousWeekId),
      ])
        .then(([currentRoster, prevRoster]) => {
          if (cancelled) return;
          setChampionsRoster(currentRoster);
          const prevWinner = prevRoster.combined[0];
          if (
            prevWinner &&
            prevWinner.uid === user.uid &&
            prevWinner.weeklyXp > 0 &&
            !skin.claimedChampionWeeks.includes(previousWeekId)
          ) {
            setClaimableWeekId(previousWeekId);
          } else {
            setClaimableWeekId(null);
          }
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          setErrorMsg('Şampiyonlar Ligi kadrosu şu anda yüklenemedi.');
          setLoading(false);
        });
    }

    return () => {
      cancelled = true;
    };
  }, [user, mode, selectedLeagueId, currentWeekId, previousWeekId, refreshTick, skin.claimedChampionWeeks]);

  const selectedIndex = LEAGUE_TIERS.findIndex((t) => t.id === selectedLeagueId);
  const selectedTier = LEAGUE_TIERS[selectedIndex >= 0 ? selectedIndex : 0];
  const isViewingOwnLeague = selectedTier.id === userLeague.tier.id;

  const displayEntries = useMemo(() => {
    if (!user) return [];
    const byUid = new Map<string, LeagueEntry>();
    for (const item of entries) {
      byUid.set(item.uid, item);
    }
    if (isViewingOwnLeague) {
      const existing = byUid.get(user.uid);
      byUid.set(user.uid, {
        uid: user.uid,
        displayName: user.displayName?.trim() || existing?.displayName || 'KodLingo Öğrencisi',
        leagueId: userLeague.tier.id,
        rankId: userRank.tier.id,
        weeklyXp: Math.max(existing?.weeklyXp ?? 0, localWeeklyXp),
      });
    }
    return sortLeagueEntries(Array.from(byUid.values()));
  }, [entries, user, isViewingOwnLeague, userLeague.tier.id, userRank.tier.id, localWeeklyXp]);

  const myPosition = useMemo(() => {
    if (!user || !isViewingOwnLeague) return null;
    const idx = displayEntries.findIndex((e) => e.uid === user.uid);
    return idx >= 0 ? idx + 1 : null;
  }, [displayEntries, user, isViewingOwnLeague]);

  const nextLeague =
    userLeague.index < LEAGUE_TIERS.length - 1 ? LEAGUE_TIERS[userLeague.index + 1] : null;
  const xpToNextLeague = nextLeague ? Math.max(0, nextLeague.minTotalXp - progress.xp) : 0;

  const isEligibleDiamond = userLeague.tier.id === 'diamond';
  const isEligibleHighRank = userRank.tier.id === 'immortal' || userRank.tier.id === 'radiant';

  return (
    <main className="mx-auto max-w-[1160px] px-5 pb-20 pt-8 sm:px-8">
      <button
        type="button"
        onClick={onBackToHub}
        className="mb-6 inline-flex items-center gap-2 text-sm text-[#94A3B8] transition-colors hover:text-[#F1F5F9]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Kurslara Dön</span>
      </button>

      {/* Mode toggle: Regular 10 Leagues vs Special Champions League */}
      <div className="mb-7 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center gap-1 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1">
          <button
            type="button"
            onClick={() => setMode('regular')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'regular'
                ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                : 'text-[#94A3B8] hover:text-[#F1F5F9]'
            }`}
          >
            <Trophy className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
            <span>Haftalık Ligler</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('champions')}
            className={`inline-flex items-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              mode === 'champions'
                ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                : 'text-[#94A3B8] hover:text-amber-300'
            }`}
          >
            <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            <span>Şampiyonlar Ligi</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenSkins}
          className="inline-flex items-center gap-2 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3.5 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
        >
          <Shirt className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
          <span>Skin & Formalar</span>
        </button>
      </div>

      {mode === 'champions' ? (
        <div>
          {/* Champions League Header */}
          <header className="mb-8 rounded-2xl border border-amber-400/35 bg-[var(--kl-surface)] p-6 sm:p-8">
            <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
              <div className="max-w-[60ch]">
                <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-300">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>1 Haftalık Özel Turnuva</span>
                </p>
                <h1 className="mt-1.5 font-display text-3xl font-extrabold tracking-tight text-[#F1F5F9] sm:text-4xl">
                  Şampiyonlar Ligi
                </h1>
                <p className="mt-2 text-sm leading-relaxed text-[#CBD5E1]">
                  <strong>Elmas Ligi’nden en iyi 5 kişi</strong> ile{' '}
                  <strong>Immortal ve Radyant ranklarından en iyi 5 kişi</strong> (toplam 10 yarışmacı)
                  bir hafta boyunca yarışır. Birinci olan oyuncu <strong>6 özel ödülün</strong> tamamını
                  kalıcı olarak kazanır.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {[
                    'Şampiyonlar Tacı',
                    'Zafer Defne Çelengi',
                    'Şampiyon Pelerini',
                    'Altın Ülke Forması',
                    'Şampiyonlar Altını',
                    'Obsidyen Zümrüt',
                  ].map((reward) => (
                    <div
                      key={reward}
                      className="flex items-center gap-1.5 rounded-lg border border-amber-400/20 bg-[var(--kl-bg)] px-2.5 py-2 text-[11px] font-medium text-amber-200"
                    >
                      <Crown className="h-3 w-3 shrink-0 text-amber-400" aria-hidden="true" />
                      <span className="truncate">{reward}</span>
                    </div>
                  ))}
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-5">
                  <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">
                      Dönem Bitimine Kalan
                    </p>
                    <p className="mt-0.5 inline-flex items-center gap-1.5 font-mono text-base font-bold tabular-nums text-amber-300">
                      <Clock className="h-4 w-4" aria-hidden="true" />
                      <span>{countdown.formatted}</span>
                      {devTimeOffsetMs !== 0 && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-amber-200">
                          Test Saati
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="h-8 w-px bg-[var(--kl-border)]" aria-hidden="true" />
                  <div>
                    <p className="text-[11px] font-medium text-[#94A3B8]">
                      Kontenjan
                    </p>
                    <p className="mt-0.5 font-mono text-base font-bold tabular-nums text-[#F1F5F9]">
                      5 Elmas + 5 Immortal/Radyant
                    </p>
                  </div>
                </div>
              </div>

              {/* Exclusive #1 Winner Mascot Preview */}
              <div className="flex flex-col items-center rounded-xl border border-amber-400/25 bg-[var(--kl-bg)] px-6 py-4 shrink-0">
                <div className="flex items-end gap-2">
                  <OwlMascot
                    hatId="champion_crown"
                    outfitId="champion_robe"
                    themeId="champion_gold"
                    countryCode={skin.countryCode}
                    size="md"
                  />
                  <OwlMascot
                    hatId="champion_laurel"
                    outfitId="champion_jersey"
                    themeId="champion_obsidian"
                    countryCode={skin.countryCode}
                    size="sm"
                  />
                </div>
                <p className="mt-2 text-xs font-bold text-amber-300">1.lik Ödül Paketi (6 Parça)</p>
                <p className="mt-0.5 text-[11px] text-[#94A3B8]">2 Şapka · 2 Kıyafet · 2 Tema</p>
                <button
                  type="button"
                  onClick={onOpenSkins}
                  className="mt-3 text-xs font-semibold text-[var(--kl-accent-text)] underline underline-offset-4 hover:opacity-85"
                >
                  Skin Dolabında Önizle
                </button>
              </div>
            </div>
          </header>

          {claimableWeekId && (
            <div className="mb-6 flex flex-col items-start justify-between gap-4 rounded-xl border border-amber-400/60 bg-amber-500/15 p-5 sm:flex-row sm:items-center">
              <div>
                <p className="font-display text-lg font-bold text-amber-200">
                  Tebrikler! {claimableWeekId} Şampiyonlar Ligi Birincisi Oldun
                </p>
                <p className="mt-1 text-xs text-amber-100/80">
                  6 özel şampiyonluk ödülünü (Taç, Defne Çelengi, Pelerin, Altın Ülke Forması, Altın ve Obsidyen temalar) hesabına kalıcı olarak ekle.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onClaimChampionRewards(claimableWeekId)}
                className="rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#141008] transition-colors hover:bg-amber-300 whitespace-nowrap"
              >
                Şampiyonluk Ödülünü Al
              </button>
            </div>
          )}

          {/* Qualification slots + Live roster */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <aside className="flex flex-col gap-4 lg:col-span-4">
              <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
                <h2 className="font-display text-base font-bold text-[#F1F5F9]">Katılım Durumun</h2>
                <div className="mt-3 flex items-center gap-3">
                  <OwlMascot
                    hatId={skin.hatId}
                    outfitId={skin.outfitId}
                    themeId={skin.themeId}
                    countryCode={skin.countryCode}
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 font-display text-sm font-bold text-[#F1F5F9]">
                      <CountryFlag code={userCountry.code} className="h-3.5 w-5 shrink-0" />
                      <span className="truncate">{userRank.displayName}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-[#94A3B8]">
                      {userLeague.tier.name} ·{' '}
                      {isEligibleDiamond || isEligibleHighRank
                        ? 'Aday havuzundasın'
                        : 'Elmas veya Immortal+ gerekir'}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
                <h3 className="font-display text-sm font-bold text-[#F1F5F9]">Kontenjan Dağılımı</h3>
                <dl className="mt-3 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <dt className="text-[#94A3B8]">Elmas Ligi (İlk 5)</dt>
                    <dd className="font-mono font-bold tabular-nums text-cyan-300">
                      {championsRoster.diamondSlots.length} / {CHAMPIONS_MAX_FROM_DIAMOND}
                    </dd>
                  </div>
                  <div className="flex items-center justify-between">
                    <dt className="text-[#94A3B8]">Immortal & Radyant (İlk 5)</dt>
                    <dd className="font-mono font-bold tabular-nums text-rose-400">
                      {championsRoster.rankSlots.length} / {CHAMPIONS_MAX_FROM_HIGH_RANK}
                    </dd>
                  </div>
                </dl>
              </div>
            </aside>

            <section className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] lg:col-span-8">
              <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                    Haftalık Şampiyonlar Kadrosu
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Dönem: {currentWeekId} · Haftalık canlı sıralama
                  </p>
                </div>
                {user && (
                  <button
                    type="button"
                    onClick={() => setRefreshTick((t) => t + 1)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] disabled:opacity-50"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                    <span>Yenile</span>
                  </button>
                )}
              </div>

              {!user ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <Crown className="mb-3 h-10 w-10 text-amber-300" aria-hidden="true" />
                  <h3 className="font-display text-lg font-bold text-[#F1F5F9]">
                    Şampiyonlar Ligi’ni Görmek İçin Giriş Yap
                  </h3>
                  <p className="mt-2 max-w-[44ch] text-sm text-[#94A3B8]">
                    Bu özel 10 kişilik lig yalnızca bulut sıralamasından oluşturulur.
                  </p>
                  <button
                    type="button"
                    onClick={onOpenAccount}
                    className="mt-5 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-[#141008] hover:bg-amber-300"
                  >
                    Google ile Giriş Yap
                  </button>
                </div>
              ) : loading ? (
                <div className="px-6 py-14 text-center text-sm text-[#94A3B8]">
                  Şampiyonlar Ligi kadrosu yükleniyor...
                </div>
              ) : errorMsg ? (
                <div className="px-6 py-14 text-center text-sm text-rose-400">{errorMsg}</div>
              ) : championsRoster.combined.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="font-display text-base font-semibold text-[#F1F5F9]">
                    Bu hafta Şampiyonlar Ligi kadrosu henüz dolmadı
                  </p>
                  <p className="mt-2 text-sm text-[#94A3B8]">
                    Elmas Ligi’nden ilk 5 ve Immortal/Radyant ranklarından ilk 5 gerçek oyuncu XP kazandığında burada canlı olarak yarışacak.
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-[var(--kl-border)]">
                  {championsRoster.combined.map((entry, idx) => {
                    const pos = idx + 1;
                    const isMe = entry.uid === user.uid;
                    return (
                      <li
                        key={entry.uid}
                        className={`flex items-center gap-3.5 px-6 py-3.5 sm:gap-4 ${
                          pos === 1 ? 'bg-amber-500/[0.08]' : ''
                        } ${isMe ? 'bg-emerald-500/[0.08]' : ''}`}
                      >
                        <span
                          className={`w-7 shrink-0 text-center font-mono text-sm font-bold tabular-nums ${
                            pos === 1 ? 'text-amber-300' : 'text-[#94A3B8]'
                          }`}
                        >
                          #{pos}
                        </span>
                        <RankBadge rankId={entry.rankId} size="sm" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                            {entry.displayName}
                            {isMe && <span className="ml-2 text-xs text-emerald-400">(Sen)</span>}
                            {pos === 1 && (
                              <Crown className="ml-1.5 inline h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                            )}
                          </p>
                          <p
                            className={`text-[11px] font-medium ${
                              entry.source === 'diamond_top5' ? 'text-cyan-300' : 'text-rose-400'
                            }`}
                          >
                            {entry.source === 'diamond_top5'
                              ? 'Elmas Ligi Kontenjanı'
                              : 'Immortal / Radyant Kontenjanı'}
                          </p>
                        </div>
                        <p className="font-mono text-sm font-bold tabular-nums text-[#F1F5F9]">
                          {entry.weeklyXp.toLocaleString('tr-TR')} XP
                        </p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </div>
      ) : (
        /* Regular 10 Leagues View */
        <>
          <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div>
              <p className="text-xs font-semibold text-[var(--kl-accent-text)]">
                Haftalık Ligler
              </p>
              <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
                {selectedTier.name}
              </h1>
              <p className="mt-2 max-w-[54ch] text-sm text-[#94A3B8]">
                {selectedTier.description} Her hafta Pazartesi 00:00 UTC’de haftalık XP sıfırlanır.
              </p>
            </div>

            <div className="flex items-center gap-5 border-t border-[var(--kl-border)] pt-4 md:border-t-0 md:pt-0">
              <div className="text-left md:text-right">
                <p className="text-[11px] font-medium text-[#64748B]">
                  Sıfırlanmaya Kalan
                </p>
                <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-base font-semibold tabular-nums text-[#F1F5F9]">
                  <Clock className="h-4 w-4 text-[var(--kl-accent-text)]" aria-hidden="true" />
                  <span>{countdown.formatted}</span>
                  {devTimeOffsetMs !== 0 && (
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-sans font-semibold text-amber-300">
                      Test Saati
                    </span>
                  )}
                </p>
              </div>
              <div className="h-9 w-px bg-[var(--kl-border)]" aria-hidden="true" />
              <div className="text-left md:text-right">
                <p className="text-[11px] font-medium text-[#64748B]">
                  Haftalık XP
                </p>
                <p className="mt-1 font-mono text-base font-semibold tabular-nums text-[var(--kl-accent-text)]">
                  {localWeeklyXp.toLocaleString('tr-TR')} XP
                </p>
              </div>
            </div>
          </header>

          <section
            aria-label="Lig kademeleri"
            className="mb-8 rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-4 sm:p-5"
          >
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-medium text-[#94A3B8]">
                Toplam 10 lig · Şu anki ligin:{' '}
                <span className="font-semibold text-[#F1F5F9]">{userLeague.tier.name}</span>
              </p>
              {nextLeague ? (
                <p className="font-mono text-xs tabular-nums text-[#94A3B8]">
                  {nextLeague.name} için {xpToNextLeague.toLocaleString('tr-TR')} toplam XP kaldı
                </p>
              ) : (
                <p className="text-xs font-semibold text-cyan-300">En üst ligdesin</p>
              )}
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {LEAGUE_TIERS.map((tier, idx) => {
                const unlocked = idx <= userLeague.index;
                const active = tier.id === selectedTier.id;
                const isMine = tier.id === userLeague.tier.id;
                return (
                  <button
                    key={tier.id}
                    type="button"
                    onClick={() => setSelectedLeagueId(tier.id)}
                    className={`relative flex min-w-[92px] flex-1 flex-col items-center gap-1.5 rounded-xl border px-2 py-3 text-center transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)] ${
                      active
                        ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                        : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                    }`}
                  >
                    <LeagueGemIcon tier={tier} size="sm" locked={!unlocked} />
                    <span
                      className={`text-[11px] font-semibold leading-tight whitespace-nowrap ${
                        active ? 'text-[#F1F5F9]' : unlocked ? 'text-[#CBD5E1]' : 'text-[#64748B]'
                      }`}
                    >
                      {tier.name.replace(' Ligi', '')}
                    </span>
                    <span className="font-mono text-[10px] tabular-nums text-[#64748B]">
                      {isMine ? (
                        'Ligin'
                      ) : unlocked ? (
                        `${tier.minTotalXp.toLocaleString('tr-TR')}+`
                      ) : (
                        <span className="inline-flex items-center gap-0.5">
                          <Lock className="h-2.5 w-2.5" aria-hidden="true" />
                          {tier.minTotalXp.toLocaleString('tr-TR')}
                        </span>
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <aside className="flex flex-col gap-5 lg:col-span-4">
              <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6">
                <div className="flex items-center gap-4">
                  <LeagueGemIcon
                    tier={selectedTier}
                    size="lg"
                    locked={selectedIndex > userLeague.index}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-[#64748B]">
                      Seçili Lig ({selectedIndex + 1}/10)
                    </p>
                    <h2 className="font-display text-xl font-bold text-[#F1F5F9]">
                      {selectedTier.name}
                    </h2>
                    <p className="mt-1 font-mono text-xs tabular-nums text-[#94A3B8]">
                      Giriş eşiği: {selectedTier.minTotalXp.toLocaleString('tr-TR')} XP
                    </p>
                  </div>
                </div>

                <div className="mt-5 border-t border-[var(--kl-border)] pt-5">
                  <div className="flex items-center gap-3.5">
                    <OwlMascot
                      hatId={skin.hatId}
                      outfitId={skin.outfitId}
                      themeId={skin.themeId}
                      countryCode={skin.countryCode}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-medium text-[#64748B]">
                        Mevcut Rankın
                      </p>
                      <p className="flex items-center gap-1.5 font-display text-lg font-bold text-[#F1F5F9]">
                        <CountryFlag code={userCountry.code} className="h-3.5 w-5 shrink-0" />
                        <span className="truncate">{userRank.displayName}</span>
                      </p>
                      <p className="mt-0.5 font-mono text-xs tabular-nums text-[#94A3B8]">
                        {progress.xp.toLocaleString('tr-TR')} toplam XP
                      </p>
                    </div>
                  </div>
                  {myPosition !== null && (
                    <p className="mt-4 flex items-center justify-between border-t border-[var(--kl-border)] pt-3 text-sm text-[#CBD5E1]">
                      <span>Bu haftaki sıran</span>
                      <span className="font-mono font-bold tabular-nums text-[var(--kl-accent-text)]">
                        #{myPosition}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
                <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Bölge Kuralları
                </h3>
                {/* Visual 3-zone bar */}
                <div className="mt-3 flex h-2 overflow-hidden rounded-full bg-[var(--kl-bg)]" aria-hidden="true">
                  <span className="w-[30%] bg-emerald-400" />
                  <span className="w-[50%] bg-[#475569]" />
                  <span className="w-[20%] bg-rose-400" />
                </div>
                <ul className="mt-3 space-y-2.5 text-xs text-[#94A3B8]">
                  <li className="flex items-center gap-2.5">
                    <ArrowUpRight className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold text-emerald-300">Yükselme Bölgesi:</strong> İlk %30 üst lige çıkar
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <Trophy className="h-4 w-4 shrink-0 text-[#94A3B8]" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold text-[#E2E8F0]">Ligde Kalır:</strong> Aradakiler bu ligde devam eder
                    </span>
                  </li>
                  <li className="flex items-center gap-2.5">
                    <ArrowDownRight className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    <span>
                      <strong className="font-semibold text-rose-300">Düşme Bölgesi:</strong> 6+ kişide son %20 alt lige düşer
                    </span>
                  </li>
                </ul>
              </div>
            </aside>

            <section
              aria-label="Haftalık sıralama tablosu"
              className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] lg:col-span-8"
            >
              <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-6 py-4">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                    Haftalık Sıralama
                  </h2>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Dönem: {currentWeekId} · Canlı bulut verileri
                  </p>
                </div>
                {user && (
                  <button
                    type="button"
                    onClick={() => setRefreshTick((t) => t + 1)}
                    disabled={loading}
                    aria-label="Sıralamayı yenile"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] disabled:opacity-50"
                  >
                    <RefreshCw
                      className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Yenile</span>
                  </button>
                )}
              </div>

              {!user ? (
                <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-bg)]">
                    <UserRound className="h-7 w-7 text-[var(--kl-accent-text)]" aria-hidden="true" />
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#F1F5F9]">
                    Sıralamaya Katıl
                  </h3>
                  <p className="mt-2 max-w-[44ch] text-sm text-[#94A3B8]">
                    Bu haftaki{' '}
                    <span className="font-mono font-semibold tabular-nums text-[var(--kl-accent-text)]">
                      {localWeeklyXp.toLocaleString('tr-TR')} XP
                    </span>{' '}
                    puanını tabloya yazdırmak için Google hesabınla giriş yap.
                  </p>
                  <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={onOpenAccount}
                      className="rounded-lg bg-[var(--kl-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90"
                    >
                      Google ile Giriş Yap
                    </button>
                    <button
                      type="button"
                      onClick={onStartLesson}
                      className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-5 py-2.5 text-sm font-medium text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
                    >
                      Ders Çözerek XP Kazan
                    </button>
                  </div>
                </div>
              ) : loading ? (
                <div className="px-6 py-14 text-center text-sm text-[#94A3B8]">
                  Haftalık sıralama yükleniyor...
                </div>
              ) : errorMsg ? (
                <div className="px-6 py-14 text-center">
                  <p className="text-sm text-rose-400">{errorMsg}</p>
                  <button
                    type="button"
                    onClick={() => setRefreshTick((t) => t + 1)}
                    className="mt-4 rounded-lg border border-[#22435A] px-4 py-2 text-xs font-medium text-[#CBD5E1] hover:text-[#F1F5F9]"
                  >
                    Tekrar Dene
                  </button>
                </div>
              ) : displayEntries.length === 0 ? (
                <div className="px-6 py-14 text-center">
                  <p className="font-display text-base font-semibold text-[#F1F5F9]">
                    Bu ligde henüz katılımcı yok
                  </p>
                  <p className="mt-2 text-sm text-[#94A3B8]">
                    {isViewingOwnLeague
                      ? 'İlk dersini tamamlayıp haftalık sıralamada yerini al.'
                      : `${selectedTier.name} ligine ulaşan öğrenciler burada canlı olarak listelenecek.`}
                  </p>
                </div>
              ) : (
                <div>
                  {(() => {
                    const { promotionEnd, relegationStart } = getZoneBoundaries(
                      displayEntries.length,
                      selectedIndex,
                    );
                    return (
                      <ul className="divide-y divide-[var(--kl-border)]">
                        {displayEntries.map((entry, idx) => {
                          const position = idx + 1;
                          const zone = getZoneForPosition(position, displayEntries.length, selectedIndex);
                          const zoneMeta = ZONE_META[zone];
                          const isMe = entry.uid === user.uid;
                          const showPromotionLineAfter =
                            promotionEnd > 0 && position === promotionEnd && position < displayEntries.length;
                          const showRelegationLineBefore =
                            relegationStart !== null && position === relegationStart;

                          return (
                            <li key={entry.uid}>
                              {showRelegationLineBefore && (
                                <div className="flex items-center gap-3 border-y border-rose-500/35 bg-rose-500/10 px-6 py-1.5 text-[11px] font-bold uppercase tracking-wider text-rose-300">
                                  <ArrowDownRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Düşme Bölgesi — Alt lige düşer</span>
                                  <span className="h-px flex-1 bg-rose-500/35" aria-hidden="true" />
                                </div>
                              )}
                              <div
                                className={`flex items-center gap-3.5 px-6 py-3.5 transition-colors sm:gap-4 ${zoneMeta.rowClass} ${
                                  isMe ? 'bg-emerald-500/[0.08]' : ''
                                }`}
                              >
                                <span
                                  className={`w-7 shrink-0 text-center font-mono text-sm font-bold tabular-nums ${
                                    position === 1
                                      ? 'text-amber-300'
                                      : position === 2
                                        ? 'text-slate-200'
                                        : position === 3
                                          ? 'text-amber-600'
                                          : 'text-[#64748B]'
                                  }`}
                                >
                                  #{position}
                                </span>

                                <RankBadge rankId={entry.rankId} size="sm" />

                                <div className="min-w-0 flex-1">
                                  <p className="flex items-center gap-1.5 truncate text-sm font-semibold text-[#F1F5F9]">
                                    <span className="truncate">{entry.displayName}</span>
                                    {isMe && (
                                      <>
                                        <CountryFlag code={userCountry.code} className="h-3 w-4 shrink-0" />
                                        <span className="text-xs font-medium text-[var(--kl-accent-text)]">
                                          (Sen)
                                        </span>
                                      </>
                                    )}
                                  </p>
                                  <p className={`text-[11px] font-medium ${zoneMeta.textClass}`}>
                                    {zone === 'safe' ? 'Ligde Kalır' : `${zoneMeta.label} Bölgesi`}
                                  </p>
                                </div>

                                <div className="text-right shrink-0">
                                  <p className="font-mono text-sm font-bold tabular-nums text-[#F1F5F9]">
                                    {entry.weeklyXp.toLocaleString('tr-TR')} XP
                                  </p>
                                </div>
                              </div>
                              {showPromotionLineAfter && (
                                <div className="flex items-center gap-3 border-y border-emerald-500/35 bg-emerald-500/10 px-6 py-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-300">
                                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                  <span>Yükselme Bölgesi — Üst lige çıkar</span>
                                  <span className="h-px flex-1 bg-emerald-500/35" aria-hidden="true" />
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    );
                  })()}

                  {displayEntries.length <= 2 && (
                    <div className="border-t border-[var(--kl-border)] px-6 py-4 text-xs text-[#64748B]">
                      Bu ligde şu an {displayEntries.length} katılımcı bulunuyor. Yeterli oyuncu katıldığında <strong className="text-emerald-300">Yükselme</strong> ve <strong className="text-rose-300">Düşme</strong> çizgileri satırlar arasında otomatik gösterilir.
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </main>
  );
}
