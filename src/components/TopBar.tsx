import type { User } from 'firebase/auth';
import { MonitorDown, ShieldCheck, UserRound } from 'lucide-react';
import { TRANSLATIONS, type LocaleId } from '../utils/i18n';

export type ActiveView = 'hub' | 'course' | 'studio' | 'leagues' | 'skins' | 'progress' | 'city' | 'gamelab' | 'friends';

interface TopBarProps {
  activeView: ActiveView;
  activeSectionFilter: 'all' | 1 | 2;
  user: User | null;
  locale: LocaleId;
  countryCode: string;
  isDeveloper?: boolean;
  unclaimedAchievementsCount?: number;
  onNavigateHub: (section: 'all' | 1 | 2) => void;
  onNavigateLeagues: () => void;
  onNavigateSkins: () => void;
  onNavigateCity: () => void;
  onNavigateGameLab: () => void;
  onNavigateFriends: () => void;
  onNavigateProgress: () => void;
  onOpenLocale: () => void;
  onOpenShortcut: () => void;
  onOpenAccount: () => void;
  onOpenDeveloper?: () => void;
  onPrimaryAction: () => void;
  primaryLabel: string;
}

export function TopBar({
  activeView,
  activeSectionFilter,
  user,
  locale,
  countryCode,
  isDeveloper = false,
  unclaimedAchievementsCount = 0,
  onNavigateHub,
  onNavigateLeagues,
  onNavigateSkins,
  onNavigateCity,
  onNavigateGameLab,
  onNavigateFriends,
  onNavigateProgress,
  onOpenLocale,
  onOpenShortcut,
  onOpenAccount,
  onOpenDeveloper,
  onPrimaryAction,
  primaryLabel,
}: TopBarProps) {
  const t = TRANSLATIONS[locale].nav;
  const linkClass = (active: boolean) =>
    `relative py-1 text-[13px] xl:text-sm font-medium transition-colors duration-150 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)] rounded ${
      active
        ? 'text-[#F1F5F9] after:absolute after:inset-x-0 after:-bottom-[19px] after:h-[2px] after:bg-[var(--kl-accent)]'
        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
    }`;

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--kl-border)] bg-[var(--kl-bg)]/95 backdrop-blur-md">
      <div className="mx-auto flex h-full max-w-[1280px] items-center justify-between gap-4 lg:gap-6 px-5 sm:px-8">
        {/* Zone 1: Cover icon + crisp solid wordmark */}
        <button
          type="button"
          onClick={() => onNavigateHub('all')}
          className="inline-flex items-center gap-2.5 font-display text-lg font-bold tracking-tight text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)] rounded"
        >
          <img
            src={`${import.meta.env.BASE_URL}pwa-192x192.png`}
            alt=""
            className="h-7 w-7 rounded-md border border-[var(--kl-border)] object-cover"
          />
          <span>KodLingo</span>
        </button>

        {/* Zone 2: Single-line navigation links */}
        <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-3.5 xl:gap-4">
          <button
            type="button"
            onClick={() => onNavigateHub('all')}
            className={linkClass((activeView === 'hub' && activeSectionFilter === 'all') || activeView === 'course')}
          >
            {t.courses}
          </button>
          <button
            type="button"
            onClick={() => onNavigateHub(1)}
            className={linkClass(activeView === 'hub' && activeSectionFilter === 1)}
          >
            {t.part1}
          </button>
          <button
            type="button"
            onClick={() => onNavigateHub(2)}
            className={linkClass(activeView === 'hub' && activeSectionFilter === 2)}
          >
            {t.part2}
          </button>
          <button
            type="button"
            onClick={onNavigateLeagues}
            className={linkClass(activeView === 'leagues')}
          >
            {t.leagues}
          </button>
          <button
            type="button"
            onClick={onNavigateSkins}
            className={linkClass(activeView === 'skins')}
          >
            {t.skins}
          </button>
          <button
            type="button"
            onClick={onNavigateCity}
            className={linkClass(activeView === 'city')}
          >
            {t.city}
          </button>
          <button
            type="button"
            onClick={onNavigateGameLab}
            className={linkClass(activeView === 'gamelab')}
          >
            {t.workshop}
          </button>
          <button
            type="button"
            onClick={onNavigateFriends}
            className={linkClass(activeView === 'friends')}
          >
            {t.friends}
          </button>
          <button
            type="button"
            onClick={onNavigateProgress}
            className={linkClass(activeView === 'progress')}
          >
            <span className="inline-flex items-center gap-1.5">
              <span>{t.progress}</span>
              {unclaimedAchievementsCount > 0 && (
                <span
                  aria-label={`${unclaimedAchievementsCount}`}
                  className="h-2 w-2 rounded-full bg-amber-400"
                />
              )}
            </span>
          </button>
        </nav>

        {/* Zone 3: Dev + Locale/Country + Install + Account + primary action */}
        <div className="flex items-center gap-2 shrink-0">
          {isDeveloper && onOpenDeveloper && (
            <button
              type="button"
              onClick={onOpenDeveloper}
              title={t.developer}
              aria-label={t.developer}
              className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/40 bg-amber-500/15 px-2.5 py-2 text-xs font-semibold text-amber-300 transition-colors duration-150 hover:bg-amber-500/25 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              <span className="hidden xl:inline">{t.developer}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLocale}
            title={t.localeBtnTitle}
            aria-label={t.localeBtnTitle}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors duration-150 hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)]"
          >
            <img
              src={`${import.meta.env.BASE_URL}flags/${countryCode.toLowerCase()}.svg`}
              alt=""
              className="h-3.5 w-5 rounded-[2px] object-cover border border-white/10"
            />
            <span className="uppercase">{locale}</span>
          </button>
          <button
            type="button"
            onClick={onOpenShortcut}
            title={t.install}
            aria-label={t.install}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)]"
          >
            <MonitorDown className="h-4 w-4" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
            <span className="hidden lg:inline">{t.install}</span>
          </button>
          <button
            type="button"
            onClick={onOpenAccount}
            aria-label={user ? t.account : t.signIn}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-2 text-xs font-medium text-[#CBD5E1] transition-colors duration-150 hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--kl-accent)]"
          >
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt=""
                referrerPolicy="no-referrer"
                className="h-4 w-4 rounded-full object-cover"
              />
            ) : (
              <UserRound
                className="h-4 w-4"
                style={{ color: user ? 'var(--kl-accent-text)' : '#94A3B8' }}
                aria-hidden="true"
              />
            )}
            <span className="hidden sm:inline max-w-[96px] truncate">
              {user ? user.displayName?.split(' ')[0] || t.account : t.signIn}
            </span>
          </button>
          <button
            type="button"
            onClick={onPrimaryAction}
            className="rounded-lg bg-[var(--kl-accent)] px-3.5 py-2 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity duration-150 hover:opacity-90 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
          >
            {primaryLabel}
          </button>
        </div>
      </div>
    </header>
  );
}
