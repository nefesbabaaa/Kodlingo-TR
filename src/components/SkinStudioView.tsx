import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Crown, Lock, Palette, Search, Shirt, Sparkles } from 'lucide-react';
import {
  COUNTRY_JERSEYS,
  COUNTRY_REGIONS,
  getCountryJersey,
  type CountryRegion,
} from '../data/countryJerseys';
import {
  HAT_ITEMS,
  OUTFIT_ITEMS,
  THEME_ITEMS,
  isHatUnlocked,
  isOutfitUnlocked,
  isThemeUnlocked,
  type HatId,
  type OutfitId,
  type SkinState,
  type ThemeId,
} from '../utils/skins';
import { CountryFlag, JerseySwatch, OwlMascot } from './OwlMascot';

interface SkinStudioViewProps {
  skin: SkinState;
  onUpdateSkin: (next: SkinState) => void;
  onBackToHub: () => void;
  onOpenChampionsLeague: () => void;
}

type StudioTab = 'jerseys' | 'gear' | 'themes';

export function SkinStudioView({
  skin,
  onUpdateSkin,
  onBackToHub,
  onOpenChampionsLeague,
}: SkinStudioViewProps) {
  const [tab, setTab] = useState<StudioTab>('jerseys');
  const [search, setSearch] = useState('');
  const [region, setRegion] = useState<'Tümü' | CountryRegion>('Tümü');

  // Allow previewing locked Champions League items on the live mascot without equipping permanently
  const [previewHat, setPreviewHat] = useState<HatId | null>(null);
  const [previewOutfit, setPreviewOutfit] = useState<OutfitId | null>(null);
  const [previewTheme, setPreviewTheme] = useState<ThemeId | null>(null);

  const displayedHat = previewHat ?? skin.hatId;
  const displayedOutfit = previewOutfit ?? skin.outfitId;
  const displayedTheme = previewTheme ?? skin.themeId;
  const isPreviewingLocked =
    (previewHat !== null && !isHatUnlocked(previewHat, skin)) ||
    (previewOutfit !== null && !isOutfitUnlocked(previewOutfit, skin)) ||
    (previewTheme !== null && !isThemeUnlocked(previewTheme, skin));

  const activeJersey = getCountryJersey(skin.countryCode);

  const filteredCountries = useMemo(() => {
    const q = search.trim().toLocaleLowerCase('tr');
    return COUNTRY_JERSEYS.filter((c) => {
      if (region !== 'Tümü' && c.region !== region) return false;
      if (!q) return true;
      return (
        c.name.toLocaleLowerCase('tr').includes(q) ||
        c.code.toLowerCase().includes(q)
      );
    });
  }, [search, region]);

  const handleSelectHat = (hatId: HatId) => {
    if (isHatUnlocked(hatId, skin)) {
      setPreviewHat(null);
      onUpdateSkin({ ...skin, hatId });
    } else {
      setPreviewHat(previewHat === hatId ? null : hatId);
    }
  };

  const handleSelectOutfit = (outfitId: OutfitId) => {
    if (isOutfitUnlocked(outfitId, skin)) {
      setPreviewOutfit(null);
      onUpdateSkin({ ...skin, outfitId });
    } else {
      setPreviewOutfit(previewOutfit === outfitId ? null : outfitId);
    }
  };

  const handleSelectTheme = (themeId: ThemeId) => {
    if (isThemeUnlocked(themeId, skin)) {
      setPreviewTheme(null);
      onUpdateSkin({ ...skin, themeId });
    } else {
      setPreviewTheme(previewTheme === themeId ? null : themeId);
    }
  };

  const handleSelectCountry = (code: string) => {
    if (skin.outfitId === 'champion_jersey' && skin.championUnlocked) {
      onUpdateSkin({ ...skin, countryCode: code });
      return;
    }
    setPreviewOutfit(null);
    onUpdateSkin({ ...skin, countryCode: code, outfitId: 'jersey' });
  };

  const activeHatName = HAT_ITEMS.find((h) => h.id === displayedHat)?.name ?? '';
  const activeOutfitName =
    displayedOutfit === 'jersey'
      ? `${activeJersey.name} Forması`
      : displayedOutfit === 'champion_jersey'
        ? `${activeJersey.name} Altın Forma`
        : OUTFIT_ITEMS.find((o) => o.id === displayedOutfit)?.name ?? '';
  const activeThemeName = THEME_ITEMS.find((t) => t.id === displayedTheme)?.name ?? '';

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

      <header className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9] sm:text-4xl">
            Skinler ve Formalar
          </h1>
          <p className="mt-2 max-w-[56ch] text-sm text-[#94A3B8]">
            {COUNTRY_JERSEYS.length} ülkenin bayraklı çubuklu formalarını, şapkalarını ve uygulama temalarını buradan değiştirebilirsin. Altın ve obsidyen ödüller Şampiyonlar Ligi birincilerine açılır.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenChampionsLeague}
          className="inline-flex items-center gap-2 self-start rounded-lg border border-amber-400/35 bg-[var(--kl-surface)] px-4 py-2.5 text-sm font-semibold text-amber-300 transition-colors hover:border-amber-400/60 md:self-auto"
        >
          <Crown className="h-4 w-4" aria-hidden="true" />
          <span>Şampiyonlar Ligi</span>
        </button>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left live mascot preview */}
        <aside className="lg:col-span-4">
          <div className="sticky top-24 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <div className="flex flex-col items-center rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] py-6">
              <OwlMascot
                hatId={displayedHat}
                outfitId={displayedOutfit}
                themeId={displayedTheme}
                countryCode={skin.countryCode}
                size="xl"
              />
              {isPreviewingLocked ? (
                <div className="mt-3 flex flex-col items-center gap-1.5 px-4 text-center">
                  <p className="text-xs font-semibold text-amber-300">
                    Kilitli ödül önizlemesi
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewHat(null);
                      setPreviewOutfit(null);
                      setPreviewTheme(null);
                    }}
                    className="text-xs text-[#94A3B8] underline underline-offset-4 hover:text-[#F1F5F9]"
                  >
                    Mevcut görünüme dön
                  </button>
                </div>
              ) : (
                <div className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                  <CountryFlag code={activeJersey.code} name={activeJersey.name} className="h-3.5 w-5" />
                  <span>{activeJersey.name}</span>
                </div>
              )}
            </div>

            <dl className="mt-4 divide-y divide-[var(--kl-border)] text-xs">
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Şapka</dt>
                <dd className="font-semibold text-[#F1F5F9]">{activeHatName}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Kıyafet</dt>
                <dd className="font-semibold text-[#F1F5F9]">{activeOutfitName}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Tema</dt>
                <dd className="font-semibold text-[#F1F5F9]">{activeThemeName}</dd>
              </div>
              <div className="flex items-center justify-between py-2.5">
                <dt className="text-[#94A3B8]">Şampiyonluk</dt>
                <dd className="font-mono font-semibold tabular-nums text-amber-300">
                  {skin.championWins}
                </dd>
              </div>
            </dl>
          </div>
        </aside>

        {/* Right customization tabs */}
        <section className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] lg:col-span-8">
          <div className="flex flex-wrap items-center gap-1 border-b border-[var(--kl-border)] p-3">
            {(
              [
                { id: 'jerseys', label: `Ülke Formaları (${COUNTRY_JERSEYS.length})`, icon: Shirt },
                { id: 'gear', label: 'Şapka & Kıyafet', icon: Sparkles },
                { id: 'themes', label: 'Temalar', icon: Palette },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                      : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {tab === 'jerseys' && (
            <div className="p-5">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <label className="relative flex-1">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#64748B]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Ülke ara (örn. Türkiye, Brezilya, Almanya...)"
                    className="w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] py-2 pl-9 pr-3 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none"
                  />
                </label>

                <div className="flex gap-1 overflow-x-auto pb-1 sm:pb-0">
                  {COUNTRY_REGIONS.map((reg) => {
                    const active = region === reg;
                    return (
                      <button
                        key={reg}
                        type="button"
                        onClick={() => setRegion(reg)}
                        className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[var(--kl-accent)] text-[var(--kl-accent-ink)] font-semibold'
                            : 'bg-[var(--kl-bg)] text-[#94A3B8] hover:text-[#F1F5F9]'
                        }`}
                      >
                        {reg}
                      </button>
                    );
                  })}
                </div>
              </div>

              {filteredCountries.length === 0 ? (
                <p className="py-12 text-center text-sm text-[#94A3B8]">
                  Aramana uygun ülke forması bulunamadı.
                </p>
              ) : (
                <div className="mt-5 grid max-h-[540px] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3 md:grid-cols-4 kod-scroll">
                  {filteredCountries.map((country) => {
                    const selected =
                      skin.countryCode === country.code &&
                      (skin.outfitId === 'jersey' || skin.outfitId === 'champion_jersey');
                    return (
                      <button
                        key={country.code}
                        type="button"
                        onClick={() => handleSelectCountry(country.code)}
                        className={`group relative flex flex-col items-center gap-2 rounded-lg border p-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                          selected
                            ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                            : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                        }`}
                      >
                        {selected && (
                          <Check
                            className="absolute right-2 top-2 h-3.5 w-3.5"
                            style={{ color: 'var(--kl-accent-text)' }}
                            aria-hidden="true"
                          />
                        )}
                        <JerseySwatch
                          jersey={country}
                          champion={skin.outfitId === 'champion_jersey' && selected}
                          className="h-12 w-12"
                        />
                        <span className="flex max-w-full items-center gap-1.5 text-xs font-medium text-[#F1F5F9]">
                          <CountryFlag code={country.code} className="h-3 w-[18px]" />
                          <span className="truncate">{country.name}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {tab === 'gear' && (
            <div className="space-y-6 p-5">
              <div>
                <h2 className="font-display text-base font-bold text-[#F1F5F9]">Şapkalar</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {HAT_ITEMS.map((item) => {
                    const unlocked = isHatUnlocked(item.id, skin);
                    const equipped = skin.hatId === item.id;
                    const previewing = previewHat === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectHat(item.id)}
                        className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                          equipped
                            ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                            : previewing
                              ? 'border-amber-400 bg-amber-500/10'
                              : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#F1F5F9]">{item.name}</p>
                            {item.exclusive && (
                              <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#94A3B8]">{item.description}</p>
                          {!unlocked && item.unlockRequirement && (
                            <p className="mt-1.5 text-[11px] font-medium text-amber-300">
                              {item.unlockRequirement} · Önizle
                            </p>
                          )}
                        </div>
                        {equipped ? (
                          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
                        ) : !unlocked ? (
                          <Lock className="h-4 w-4 shrink-0 text-amber-300/80" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-t border-[var(--kl-border)] pt-6">
                <h2 className="font-display text-base font-bold text-[#F1F5F9]">Kıyafetler</h2>
                <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {OUTFIT_ITEMS.map((item) => {
                    const unlocked = isOutfitUnlocked(item.id, skin);
                    const equipped = skin.outfitId === item.id;
                    const previewing = previewOutfit === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleSelectOutfit(item.id)}
                        className={`flex items-start justify-between gap-3 rounded-lg border p-4 text-left transition-colors ${
                          equipped
                            ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                            : previewing
                              ? 'border-amber-400 bg-amber-500/10'
                              : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-[#F1F5F9]">{item.name}</p>
                            {item.exclusive && (
                              <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                            )}
                          </div>
                          <p className="mt-1 text-xs text-[#94A3B8]">{item.description}</p>
                          {!unlocked && item.unlockRequirement && (
                            <p className="mt-1.5 text-[11px] font-medium text-amber-300">
                              {item.unlockRequirement} · Önizle
                            </p>
                          )}
                        </div>
                        {equipped ? (
                          <Check className="h-4 w-4 shrink-0" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
                        ) : !unlocked ? (
                          <Lock className="h-4 w-4 shrink-0 text-amber-300/80" aria-hidden="true" />
                        ) : null}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'themes' && (
            <div className="p-5">
              <h2 className="font-display text-base font-bold text-[#F1F5F9]">Uygulama Temaları</h2>
              <p className="mt-1 text-xs text-[#94A3B8]">
                Seçtiğin tema tüm sayfalardaki zemin, kart ve vurgu renklerini birlikte günceller.
              </p>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
                {THEME_ITEMS.map((item) => {
                  const unlocked = isThemeUnlocked(item.id, skin);
                  const equipped = skin.themeId === item.id;
                  const previewing = previewTheme === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectTheme(item.id)}
                      className={`flex flex-col items-start gap-3 rounded-lg border p-4 text-left transition-colors ${
                        equipped
                          ? 'border-[var(--kl-accent)] bg-[var(--kl-surface-alt)]'
                          : previewing
                            ? 'border-amber-400 bg-amber-500/10'
                            : 'border-[var(--kl-border)] bg-[var(--kl-bg)] hover:border-[var(--kl-border-hover)]'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <div className="flex items-center gap-1.5" aria-hidden="true">
                          <span
                            className="h-6 w-10 rounded border border-white/15"
                            style={{ backgroundColor: item.previewHex }}
                          />
                          <span
                            className="h-6 w-6 rounded border border-white/15"
                            style={{ backgroundColor: item.secondaryHex }}
                          />
                        </div>
                        {equipped ? (
                          <Check className="h-4 w-4" style={{ color: 'var(--kl-accent-text)' }} aria-hidden="true" />
                        ) : !unlocked ? (
                          <Lock className="h-4 w-4 text-amber-300" aria-hidden="true" />
                        ) : null}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#F1F5F9]">{item.name}</p>
                        <p className="mt-1 text-xs text-[#94A3B8]">{item.description}</p>
                        {!unlocked && item.unlockRequirement && (
                          <p className="mt-1.5 text-[11px] font-medium text-amber-300">
                            {item.unlockRequirement}
                          </p>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
