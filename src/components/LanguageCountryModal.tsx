import { useEffect, useMemo, useState } from 'react';
import { Check, Globe, Search, X } from 'lucide-react';
import { COUNTRY_JERSEYS, getCountryJersey, type CountryRegion } from '../data/countryJerseys';
import {
  LOCALE_MAP,
  SUPPORTED_LOCALES,
  TRANSLATIONS,
  suggestLocaleForCountry,
  type LocaleId,
} from '../utils/i18n';

interface LanguageCountryModalProps {
  open: boolean;
  locale: LocaleId;
  countryCode: string;
  onSelectLocale: (locale: LocaleId) => void;
  onSelectCountry: (countryCode: string) => void;
  onClose: () => void;
}

const REGIONS: ('all' | CountryRegion)[] = ['all', 'Avrupa', 'Amerika', 'Asya', 'Afrika', 'Okyanusya'];

export function LanguageCountryModal({
  open,
  locale,
  countryCode,
  onSelectLocale,
  onSelectCountry,
  onClose,
}: LanguageCountryModalProps) {
  const [countryQuery, setCountryQuery] = useState('');
  const [regionFilter, setRegionFilter] = useState<'all' | CountryRegion>('all');

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const t = TRANSLATIONS[locale].localeModal;
  const activeCountry = useMemo(() => getCountryJersey(countryCode), [countryCode]);
  const suggestedLocale = useMemo(
    () => suggestLocaleForCountry(activeCountry.code),
    [activeCountry.code],
  );
  const showSuggestion = suggestedLocale !== null && suggestedLocale !== locale;

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLocaleLowerCase('tr-TR');
    return COUNTRY_JERSEYS.filter((c) => {
      if (regionFilter !== 'all' && c.region !== regionFilter) return false;
      if (!q) return true;
      return (
        c.name.toLocaleLowerCase('tr-TR').includes(q) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [countryQuery, regionFilter]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="locale-modal-title"
        className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-6 shadow-2xl kod-scroll"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[var(--kl-border)] pb-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--kl-surface-alt)] text-[var(--kl-accent-text)]">
              <Globe className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <h2
                id="locale-modal-title"
                className="truncate font-display text-lg font-bold text-[#F1F5F9]"
              >
                {t.title}
              </h2>
              <p className="truncate text-xs text-[#94A3B8]">{t.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Language Section */}
        <section className="mt-5">
          <h3 className="text-xs font-semibold text-[#94A3B8]">{t.languageSection}</h3>
          <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
            {SUPPORTED_LOCALES.map((item) => {
              const active = item.id === locale;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectLocale(item.id)}
                  className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                    active
                      ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                      : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={`${import.meta.env.BASE_URL}flags/${item.flagCode}.svg`}
                      alt=""
                      className="h-4 w-6 shrink-0 rounded-[2px] object-cover border border-white/10"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#F1F5F9]">
                        {item.nativeName}
                      </p>
                      <p className="truncate text-[10px] text-[#64748B]">
                        {item.englishName}
                        {item.dir === 'rtl' ? ' · RTL' : ''}
                      </p>
                    </div>
                  </div>
                  {active && (
                    <Check
                      className="h-3.5 w-3.5 shrink-0 text-[var(--kl-accent-text)]"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        {/* Smart country->language suggestion */}
        {showSuggestion && suggestedLocale && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-sky-100">
              <img
                src={`${import.meta.env.BASE_URL}flags/${activeCountry.code.toLowerCase()}.svg`}
                alt=""
                className="h-3.5 w-5 rounded-[2px] object-cover"
              />
              <span>
                {t.suggestedHint}{' '}
                <strong className="font-semibold text-white">
                  {LOCALE_MAP[suggestedLocale].nativeName}
                </strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onSelectLocale(suggestedLocale)}
              className="rounded-lg bg-sky-400 px-3 py-1 text-xs font-bold text-[#081A2B] hover:bg-sky-300"
            >
              {t.applySuggested}
            </button>
          </div>
        )}

        {/* Country Section */}
        <section className="mt-6 border-t border-[var(--kl-border)] pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <h3 className="text-xs font-semibold text-[#94A3B8]">{t.countrySection}</h3>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-[var(--kl-border)] bg-[var(--kl-bg)] px-2 py-0.5 text-[11px] font-medium text-[#E2E8F0]">
                <img
                  src={`${import.meta.env.BASE_URL}flags/${activeCountry.code.toLowerCase()}.svg`}
                  alt=""
                  className="h-3 w-4 rounded-[1px] object-cover"
                />
                <span>{activeCountry.name}</span>
              </span>
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#64748B]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={countryQuery}
                onChange={(e) => setCountryQuery(e.target.value)}
                placeholder={t.searchCountry}
                className="w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] py-1.5 pl-8 pr-3 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-1 overflow-x-auto pb-1">
            {REGIONS.map((reg) => {
              const active = regionFilter === reg;
              return (
                <button
                  key={reg}
                  type="button"
                  onClick={() => setRegionFilter(reg)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap transition-colors ${
                    active
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  {reg === 'all' ? t.allRegions : reg}
                </button>
              );
            })}
          </div>

          <div className="mt-3 grid max-h-60 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 kod-scroll">
            {filteredCountries.map((country) => {
              const active = country.code === activeCountry.code;
              return (
                <button
                  key={country.code}
                  type="button"
                  onClick={() => onSelectCountry(country.code)}
                  className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                    active
                      ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'border-[var(--kl-border)] bg-[var(--kl-bg)] text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]'
                  }`}
                >
                  <img
                    src={`${import.meta.env.BASE_URL}flags/${country.code.toLowerCase()}.svg`}
                    alt=""
                    loading="lazy"
                    className="h-3.5 w-5 shrink-0 rounded-[2px] object-cover border border-white/10"
                  />
                  <span className="truncate flex-1">{country.name}</span>
                  {active && (
                    <Check className="h-3 w-3 shrink-0 text-[var(--kl-accent-text)]" aria-hidden="true" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <div className="mt-5 flex justify-end border-t border-[var(--kl-border)] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-[var(--kl-accent)] px-4 py-2 text-xs font-semibold text-[var(--kl-accent-ink)] hover:opacity-90"
          >
            {t.done}
          </button>
        </div>
      </div>
    </div>
  );
}
