import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  Copy,
  Flame,
  Gamepad2,
  Loader2,
  Trophy,
  UserMinus,
  X,
} from 'lucide-react';
import type { PublicProfileRecord } from '../services/socialService';
import { loadPublicProfile } from '../services/socialService';
import { getCountryJersey } from '../data/countryJerseys';
import { GAME_PROJECTS } from '../data/gameProjects';
import { LEAGUE_TIERS } from '../utils/leagues';
import { RANK_TIERS } from '../utils/ranks';
import type { HatId, OutfitId } from '../utils/skins';
import { MAX_BIO_LENGTH, formatFriendCode, formatRelativeTimestamp, sanitizeBio } from '../utils/socialHelpers';
import { CountryFlag, OwlMascot } from './OwlMascot';
import { RankBadge } from './RankBadge';

interface FriendProfileModalProps {
  open: boolean;
  targetUid: string | null;
  fallbackName: string;
  fallbackCountry: string;
  isSelf: boolean;
  selfProfile?: PublicProfileRecord | null;
  isDeveloper?: boolean;
  onClose: () => void;
  onSaveBio?: (bio: string) => Promise<void>;
  onStartCoopWithFriend?: (friendUid: string, friendName: string) => void;
  onRemoveFriend?: () => Promise<void>;
}

const VALID_HATS: HatId[] = ['none', 'headphones', 'cap', 'beanie', 'champion_crown', 'champion_laurel'];
const VALID_OUTFITS: OutfitId[] = ['hoodie', 'jersey', 'champion_jersey', 'suit', 'champion_robe'];

function safeHat(id: string): HatId {
  return VALID_HATS.includes(id as HatId) ? (id as HatId) : 'headphones';
}

function safeOutfit(id: string): OutfitId {
  return VALID_OUTFITS.includes(id as OutfitId) ? (id as OutfitId) : 'jersey';
}

export function FriendProfileModal({
  open,
  targetUid,
  fallbackName,
  fallbackCountry,
  isSelf,
  selfProfile,
  isDeveloper = false,
  onClose,
  onSaveBio,
  onStartCoopWithFriend,
  onRemoveFriend,
}: FriendProfileModalProps) {
  const [profile, setProfile] = useState<PublicProfileRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [bioDraft, setBioDraft] = useState('');
  const [savingBio, setSavingBio] = useState(false);
  const [bioSaved, setBioSaved] = useState(false);

  useEffect(() => {
    if (!open || !targetUid) return;
    setConfirmRemove(false);
    setError(null);
    setBioSaved(false);

    if (isSelf && selfProfile) {
      setProfile(selfProfile);
      setBioDraft(selfProfile.bio);
      setLoading(false);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setProfile(null);
    void loadPublicProfile(targetUid)
      .then((data) => {
        if (cancelled) return;
        setProfile(data);
        if (data) setBioDraft(data.bio);
      })
      .catch(() => {
        if (cancelled) return;
        setError('Profil bilgileri şu anda yüklenemedi.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, targetUid, isSelf, selfProfile]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open || !targetUid) return null;

  const displayName = profile?.displayName ?? fallbackName;
  const countryCode = profile?.countryCode ?? fallbackCountry;
  const country = getCountryJersey(countryCode);
  const rankTier = RANK_TIERS.find((r) => r.id === profile?.rankId) ?? RANK_TIERS[0];
  const leagueTier = LEAGUE_TIERS.find((l) => l.id === profile?.leagueId) ?? LEAGUE_TIERS[0];

  const handleCopyCode = async () => {
    if (!profile?.friendCode) return;
    try {
      await navigator.clipboard.writeText(formatFriendCode(profile.friendCode));
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSaveBio = async () => {
    if (!onSaveBio || isDeveloper) return;
    setSavingBio(true);
    setError(null);
    try {
      const cleaned = sanitizeBio(bioDraft);
      await onSaveBio(cleaned);
      setProfile((prev) => (prev ? { ...prev, bio: cleaned } : prev));
      setBioSaved(true);
      window.setTimeout(() => setBioSaved(false), 2000);
    } catch {
      setError('Biyografi kaydedilemedi.');
    } finally {
      setSavingBio(false);
    }
  };

  const handleConfirmRemove = async () => {
    if (!onRemoveFriend) return;
    try {
      await onRemoveFriend();
      onClose();
    } catch {
      setError('Arkadaşlıktan çıkarılırken bir sorun oluştu.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="friend-profile-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[520px] overflow-hidden rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <CountryFlag code={countryCode} name={country.name} className="h-4 w-6" />
            <h2 id="friend-profile-title" className="font-display text-lg font-bold text-[#F1F5F9]">
              {isSelf ? 'Profil Kartım' : 'Arkadaş Profili'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-1.5 text-[#94A3B8] transition-colors hover:bg-[var(--kl-surface-alt)] hover:text-[#F1F5F9]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center gap-3 py-12 text-[#94A3B8]">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--kl-accent-text)]" aria-hidden="true" />
              <p className="text-sm">Profil yükleniyor...</p>
            </div>
          ) : error && !profile ? (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
              {error}
            </div>
          ) : (
            <div className="space-y-5">
              {/* Mascot & Identity Header */}
              <div className="flex flex-col items-center gap-4 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-5 sm:flex-row">
                <div className="shrink-0 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-2">
                  <OwlMascot
                    hatId={safeHat(profile?.hatId ?? 'headphones')}
                    outfitId={safeOutfit(profile?.outfitId ?? 'jersey')}
                    countryCode={countryCode}
                    size="md"
                  />
                </div>
                <div className="min-w-0 flex-1 text-center sm:text-left">
                  <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
                    <h3 className="truncate font-display text-xl font-bold text-[#F1F5F9]">
                      {displayName}
                    </h3>
                    <CountryFlag code={countryCode} name={country.name} className="h-3.5 w-5" />
                  </div>
                  <p className="mt-1 text-xs text-[#94A3B8]">
                    {country.name}
                    {profile?.updatedAtMs ? ` · Son güncelleme: ${formatRelativeTimestamp(profile.updatedAtMs)}` : ''}
                  </p>

                  {profile && (
                    <div className="mt-3 flex flex-wrap items-center justify-center gap-3 sm:justify-start">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: rankTier.accentHex }}>
                        <RankBadge rankId={rankTier.id} size="sm" />
                        <span>{rankTier.name}</span>
                      </span>
                      <span className="text-[#475569]" aria-hidden="true">·</span>
                      <span className="text-xs font-semibold" style={{ color: leagueTier.accentHex }}>
                        {leagueTier.name}
                      </span>
                    </div>
                  )}

                  {profile?.friendCode && (
                    <button
                      type="button"
                      onClick={() => void handleCopyCode()}
                      className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)]"
                    >
                      <span>{formatFriendCode(profile.friendCode)}</span>
                      {copiedCode ? (
                        <Check className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                      ) : (
                        <Copy className="h-3 w-3 text-[#94A3B8]" aria-hidden="true" />
                      )}
                    </button>
                  )}
                </div>
              </div>

              {!profile ? (
                <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4 text-center text-sm text-[#94A3B8]">
                  Bu arkadaşın profil kartı henüz eşitlenmemiş. Bir sonraki girişinde XP, rank ve oyun istatistikleri burada görünecek.
                </div>
              ) : (
                <>
                  {/* Bio */}
                  <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-4">
                    <p className="text-xs font-semibold text-[#94A3B8]">Hakkında</p>
                    {isSelf && onSaveBio ? (
                      <div className="mt-2 space-y-2">
                        <textarea
                          value={bioDraft}
                          onChange={(e) => setBioDraft(e.target.value.slice(0, MAX_BIO_LENGTH))}
                          rows={2}
                          disabled={isDeveloper}
                          placeholder="Kendinden ve yapmak istediğin oyunlardan kısaca bahset..."
                          className="w-full resize-none rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-60"
                        />
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-mono text-[#64748B]">
                            {bioDraft.length} / {MAX_BIO_LENGTH}
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleSaveBio()}
                            disabled={savingBio || isDeveloper}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--kl-accent)] px-3 py-1.5 font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                          >
                            {bioSaved ? (
                              <>
                                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Kaydedildi</span>
                              </>
                            ) : savingBio ? (
                              <span>Kaydediliyor...</span>
                            ) : (
                              <span>Kaydet</span>
                            )}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#E2E8F0]">
                        {profile.bio.trim().length > 0
                          ? profile.bio
                          : 'Henüz kısa bir tanıtım yazmamış.'}
                      </p>
                    )}
                  </div>

                  {/* Stats Grid */}
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Award className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
                        <span>Toplam XP</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.xp.toLocaleString('tr-TR')}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Flame className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        <span>Güncel Seri</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.streak} gün
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <BookOpen className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
                        <span>Dersler</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.completedLessonsCount}
                        <span className="text-xs font-normal text-[#64748B]"> / 810</span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Gamepad2 className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                        <span>Oyun Projesi</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.completedGamesCount}
                        <span className="text-xs font-normal text-[#64748B]"> / {GAME_PROJECTS.length}</span>
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Flame className="h-3.5 w-3.5 text-orange-400" aria-hidden="true" />
                        <span>En İyi Seri</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.bestStreak} gün
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] p-3.5">
                      <div className="flex items-center gap-1.5 text-[11px] text-[#94A3B8]">
                        <Trophy className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                        <span>Şampiyonluk</span>
                      </div>
                      <p className="mt-1 font-mono text-xl font-bold tabular-nums text-[#F1F5F9]">
                        {profile.championWins}
                      </p>
                    </div>
                  </div>
                </>
              )}

              {error && (
                <p className="text-xs text-rose-300">{error}</p>
              )}

              {/* Actions */}
              {!isSelf && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--kl-border)] pt-4">
                  {onStartCoopWithFriend && (
                    <button
                      type="button"
                      disabled={isDeveloper}
                      onClick={() => {
                        onClose();
                        onStartCoopWithFriend(targetUid, displayName);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg bg-[var(--kl-accent)] px-4 py-2 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-50"
                    >
                      <Gamepad2 className="h-4 w-4" aria-hidden="true" />
                      <span>Birlikte Oyun Yap</span>
                    </button>
                  )}

                  {onRemoveFriend && (
                    confirmRemove ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmRemove()}
                          className="rounded-lg border border-rose-500/40 bg-rose-500/20 px-3 py-2 text-xs font-semibold text-rose-200 hover:bg-rose-500/30"
                        >
                          Eminim, Çıkar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRemove(false)}
                          className="rounded-lg border border-[var(--kl-border)] px-3 py-2 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
                        >
                          Vazgeç
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        disabled={isDeveloper}
                        onClick={() => setConfirmRemove(true)}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] px-3 py-2 text-xs font-medium text-[#94A3B8] transition-colors hover:border-rose-500/40 hover:text-rose-300 disabled:opacity-50"
                      >
                        <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Arkadaşlıktan Çıkar</span>
                      </button>
                    )
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
