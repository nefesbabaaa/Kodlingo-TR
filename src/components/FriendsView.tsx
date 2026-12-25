import { useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Copy,
  Eye,
  Gamepad2,
  Plus,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { GAME_PROJECTS } from '../data/gameProjects';
import {
  acceptFriendRequest,
  createCoopRoom,
  ensureFriendCode,
  joinCoopRoomByCode,
  removeFriendRelation,
  sendFriendRequestByCode,
  subscribeFriendRequests,
  subscribeMyCoopRooms,
  syncPublicProfile,
  type CoopRoomRecord,
  type FriendRequestRecord,
  type PublicProfileRecord,
} from '../services/socialService';
import type { ProgressState } from '../types/curriculum';
import type { GameLabState } from '../utils/gameSandbox';
import { getLeagueForXp } from '../utils/leagues';
import { getRankInfo } from '../utils/ranks';
import type { SkinState } from '../utils/skins';
import {
  MAX_ROOM_MEMBERS,
  formatFriendCode,
  formatRelativeTimestamp,
  generateFriendCode,
  sanitizeDisplayName,
} from '../utils/socialHelpers';
import { CoopRoomView, type AcceptedFriendSummary } from './CoopRoomView';
import { FriendProfileModal } from './FriendProfileModal';
import { CountryFlag } from './OwlMascot';

const BLANK_GAME_TEMPLATE = `const oyuncu = { x: W / 2, y: H / 2, r: 18, hiz: 240 };

function update(dt) {
  if (tus('ArrowLeft') || tus('KeyA')) oyuncu.x -= oyuncu.hiz * dt;
  if (tus('ArrowRight') || tus('KeyD')) oyuncu.x += oyuncu.hiz * dt;
  if (tus('ArrowUp') || tus('KeyW')) oyuncu.y -= oyuncu.hiz * dt;
  if (tus('ArrowDown') || tus('KeyS')) oyuncu.y += oyuncu.hiz * dt;
  oyuncu.x = Math.max(oyuncu.r, Math.min(W - oyuncu.r, oyuncu.x));
  oyuncu.y = Math.max(oyuncu.r, Math.min(H - oyuncu.r, oyuncu.y));
}

function draw() {
  ctx.fillStyle = '#071521';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#10B981';
  ctx.beginPath();
  ctx.arc(oyuncu.x, oyuncu.y, oyuncu.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#E2E8F0';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('Ortak oyunumuz başladı!', 18, 28);
}`;

interface FriendsViewProps {
  user: User | null;
  progress: ProgressState;
  skin: SkinState;
  gameLab: GameLabState;
  effectiveStreak: number;
  isDeveloper?: boolean;
  initialRoomId?: string | null;
  onClearInitialRoom?: () => void;
  onOpenAccount: () => void;
  onBackToHub: () => void;
}

export function FriendsView({
  user,
  progress,
  skin,
  gameLab,
  effectiveStreak,
  isDeveloper = false,
  initialRoomId = null,
  onClearInitialRoom,
  onOpenAccount,
  onBackToHub,
}: FriendsViewProps) {
  const [friendCode, setFriendCode] = useState<string>('');
  const [requests, setRequests] = useState<FriendRequestRecord[]>([]);
  const [rooms, setRooms] = useState<CoopRoomRecord[]>([]);
  const [activeRoomId, setActiveRoomId] = useState<string | null>(initialRoomId);

  const [addCodeInput, setAddCodeInput] = useState('');
  const [addFeedback, setAddFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [addBusy, setAddBusy] = useState(false);

  const [joinRoomInput, setJoinRoomInput] = useState('');
  const [roomTitleInput, setRoomTitleInput] = useState('Bizim Oyunumuz');
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(GAME_PROJECTS[4].id);
  const [roomBusy, setRoomBusy] = useState(false);
  const [roomFeedback, setRoomFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  const [copiedMyCode, setCopiedMyCode] = useState(false);
  const [profileTarget, setProfileTarget] = useState<{
    uid: string;
    displayName: string;
    countryCode: string;
    requestId?: string;
    isSelf?: boolean;
  } | null>(null);

  useEffect(() => {
    if (initialRoomId) {
      setActiveRoomId(initialRoomId);
      onClearInitialRoom?.();
    }
  }, [initialRoomId, onClearInitialRoom]);

  const selfProfileSnapshot = useMemo<PublicProfileRecord | null>(() => {
    if (!user) return null;
    const rank = getRankInfo(progress.xp);
    const league = getLeagueForXp(progress.xp);
    return {
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName),
      friendCode: friendCode || generateFriendCode(user.uid),
      countryCode: skin.countryCode,
      xp: progress.xp,
      streak: effectiveStreak,
      bestStreak: Math.max(progress.bestStreak, effectiveStreak),
      completedLessonsCount: progress.completedIds.length,
      completedGamesCount: gameLab.completedProjectIds.length,
      rankId: rank.tier.id,
      leagueId: league.tier.id,
      hatId: skin.hatId,
      outfitId: skin.outfitId,
      championWins: skin.championWins,
      bio: '',
      updatedAtMs: Date.now(),
    };
  }, [user, friendCode, progress, skin, gameLab.completedProjectIds.length, effectiveStreak]);

  // Register friend code, sync public profile, and attach real-time listeners
  useEffect(() => {
    if (!user) return;
    setFriendCode(generateFriendCode(user.uid));

    if (!isDeveloper) {
      void ensureFriendCode(user, skin.countryCode)
        .then((code) => setFriendCode(code))
        .catch(() => {});

      const rank = getRankInfo(progress.xp);
      const league = getLeagueForXp(progress.xp);
      void syncPublicProfile(user, {
        countryCode: skin.countryCode,
        xp: progress.xp,
        streak: effectiveStreak,
        bestStreak: Math.max(progress.bestStreak, effectiveStreak),
        completedLessonsCount: progress.completedIds.length,
        completedGamesCount: gameLab.completedProjectIds.length,
        rankId: rank.tier.id,
        leagueId: league.tier.id,
        hatId: skin.hatId,
        outfitId: skin.outfitId,
        championWins: skin.championWins,
      }).catch(() => {});
    }

    const unsubReqs = subscribeFriendRequests(user.uid, setRequests);
    const unsubRooms = subscribeMyCoopRooms(user.uid, setRooms);

    return () => {
      unsubReqs();
      unsubRooms();
    };
  }, [
    user?.uid,
    isDeveloper,
    skin.countryCode,
    skin.hatId,
    skin.outfitId,
    skin.championWins,
    progress.xp,
    progress.completedIds.length,
    progress.bestStreak,
    effectiveStreak,
    gameLab.completedProjectIds.length,
  ]);

  const acceptedFriends = useMemo<AcceptedFriendSummary[]>(() => {
    if (!user) return [];
    return requests
      .filter((r) => r.status === 'accepted')
      .map((r) => {
        const isSender = r.fromUid === user.uid;
        return {
          requestId: r.id,
          uid: isSender ? r.toUid : r.fromUid,
          displayName: isSender ? r.toName : r.fromName,
          countryCode: isSender ? r.toCountry : r.fromCountry,
        };
      });
  }, [requests, user]);

  const incomingPending = useMemo(
    () => (user ? requests.filter((r) => r.status === 'pending' && r.toUid === user.uid) : []),
    [requests, user],
  );

  const outgoingPending = useMemo(
    () => (user ? requests.filter((r) => r.status === 'pending' && r.fromUid === user.uid) : []),
    [requests, user],
  );

  if (!user) {
    return (
      <main className="mx-auto w-full max-w-[820px] px-5 pb-20 pt-10 sm:px-8">
        <button
          type="button"
          onClick={onBackToHub}
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kurslara Dön</span>
        </button>

        <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-8 text-center">
          <Users className="mx-auto h-11 w-11 text-[var(--kl-accent-text)]" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#F1F5F9]">
            Arkadaşlar ve Ortak Oyun Odaları
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#94A3B8]">
            Arkadaş kodu ile gerçek kullanıcıları ekle, profillerine göz at ve aynı odada canlı kod yazıp sohbet ederek birlikte oyun geliştir.
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--kl-accent)] px-5 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90"
          >
            <span>Google ile Giriş Yap</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </main>
    );
  }

  if (activeRoomId) {
    return (
      <>
        <CoopRoomView
          roomId={activeRoomId}
          user={user}
          countryCode={skin.countryCode}
          acceptedFriends={acceptedFriends}
          isDeveloper={isDeveloper}
          onViewFriendProfile={(f) =>
            setProfileTarget({
              uid: f.uid,
              displayName: f.displayName,
              countryCode: f.countryCode,
              isSelf: f.uid === user.uid,
            })
          }
          onBack={() => setActiveRoomId(null)}
        />
        <FriendProfileModal
          open={Boolean(profileTarget)}
          targetUid={profileTarget?.uid ?? null}
          fallbackName={profileTarget?.displayName ?? ''}
          fallbackCountry={profileTarget?.countryCode ?? 'TR'}
          isSelf={Boolean(profileTarget?.isSelf)}
          selfProfile={selfProfileSnapshot}
          isDeveloper={isDeveloper}
          onClose={() => setProfileTarget(null)}
        />
      </>
    );
  }

  const handleCopyMyCode = async () => {
    try {
      await navigator.clipboard.writeText(formatFriendCode(friendCode));
      setCopiedMyCode(true);
      window.setTimeout(() => setCopiedMyCode(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSendFriendRequest = async () => {
    if (isDeveloper) return;
    setAddBusy(true);
    setAddFeedback(null);
    try {
      const res = await sendFriendRequestByCode(user, skin.countryCode, addCodeInput);
      setAddCodeInput('');
      setAddFeedback({
        kind: 'ok',
        text: res.alreadyConnected
          ? `${res.targetName} ile zaten bir bağlantın veya bekleyen isteğin var.`
          : `${res.targetName} adlı kullanıcıya arkadaşlık isteği gönderildi.`,
      });
    } catch (err) {
      setAddFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Arkadaşlık isteği gönderilemedi.',
      });
    } finally {
      setAddBusy(false);
    }
  };

  const handleCreateRoom = async (inviteFriend?: { uid: string; name: string }) => {
    if (isDeveloper) return;
    setRoomBusy(true);
    setRoomFeedback(null);
    try {
      const tpl = GAME_PROJECTS.find((p) => p.id === selectedTemplateId);
      const room = await createCoopRoom(user, skin.countryCode, {
        title: inviteFriend ? `${inviteFriend.name} ile Oyun` : roomTitleInput,
        baseProjectId: tpl ? tpl.id : 'blank',
        starterCode: tpl ? tpl.solutionCode : BLANK_GAME_TEMPLATE,
        canvasWidth: tpl?.canvasWidth ?? 560,
        canvasHeight: tpl?.canvasHeight ?? 360,
        initialFriendUid: inviteFriend?.uid,
      });
      setActiveRoomId(room.roomId);
    } catch (err) {
      setRoomFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Oda oluşturulamadı.',
      });
    } finally {
      setRoomBusy(false);
    }
  };

  const handleJoinRoom = async () => {
    if (isDeveloper) return;
    setRoomBusy(true);
    setRoomFeedback(null);
    try {
      const room = await joinCoopRoomByCode(user, skin.countryCode, joinRoomInput);
      setJoinRoomInput('');
      setActiveRoomId(room.roomId);
    } catch (err) {
      setRoomFeedback({
        kind: 'err',
        text: err instanceof Error ? err.message : 'Odaya katılınamadı.',
      });
    } finally {
      setRoomBusy(false);
    }
  };

  const handleSaveMyBio = async (bio: string) => {
    if (!user || isDeveloper) return;
    const rank = getRankInfo(progress.xp);
    const league = getLeagueForXp(progress.xp);
    await syncPublicProfile(user, {
      countryCode: skin.countryCode,
      xp: progress.xp,
      streak: effectiveStreak,
      bestStreak: Math.max(progress.bestStreak, effectiveStreak),
      completedLessonsCount: progress.completedIds.length,
      completedGamesCount: gameLab.completedProjectIds.length,
      rankId: rank.tier.id,
      leagueId: league.tier.id,
      hatId: skin.hatId,
      outfitId: skin.outfitId,
      championWins: skin.championWins,
      bio,
    });
  };

  return (
    <main className="mx-auto w-full max-w-[1160px] px-5 pb-20 pt-6 sm:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 border-b border-[var(--kl-border)] pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <button
            type="button"
            onClick={onBackToHub}
            className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kurslar</span>
          </button>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#F1F5F9]">
            Arkadaşlar ve Ortak Atölye
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Arkadaşlarını ekle, profillerini incele ve aynı odada canlı kod yazarak birlikte oyun geliştir.
          </p>
        </div>

        {/* Own Friend Code Card */}
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-3">
          <div className="px-1">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
              Arkadaş Kodun
            </p>
            <p className="font-mono text-sm font-bold text-[#F1F5F9]">
              {formatFriendCode(friendCode)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopyMyCode()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-2.5 py-2 text-xs font-semibold text-[#CBD5E1] transition-colors hover:border-[var(--kl-border-hover)]"
          >
            {copiedMyCode ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span>Kopyalandı</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kopyala</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() =>
              setProfileTarget({
                uid: user.uid,
                displayName: sanitizeDisplayName(user.displayName),
                countryCode: skin.countryCode,
                isSelf: true,
              })
            }
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--kl-surface-alt)] px-2.5 py-2 text-xs font-semibold text-[#F1F5F9] transition-colors hover:opacity-90"
          >
            <Eye className="h-3.5 w-3.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
            <span>Profilim</span>
          </button>
        </div>
      </div>

      {isDeveloper && (
        <div className="mt-5 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200">
          Geliştirici modundasın: arkadaş ekleme, profil düzenleme ve ortak oda oluşturma güvenlik amacıyla geçici olarak devre dışı bırakıldı.
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left column: Add Friend + Requests + Friend List */}
        <section className="space-y-5 lg:col-span-6">
          {/* Add Friend by Code */}
          <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#F1F5F9]">
              <UserPlus className="h-4.5 w-4.5 text-[var(--kl-accent-text)]" aria-hidden="true" />
              <span>Arkadaş Ekle</span>
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              Arkadaşının paylaştığı 8 karakterli kodu girerek istek gönder.
            </p>
            <div className="mt-3 flex gap-2">
              <input
                type="text"
                value={addCodeInput}
                onChange={(e) => setAddCodeInput(e.target.value.toUpperCase())}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && addCodeInput.trim()) {
                    void handleSendFriendRequest();
                  }
                }}
                disabled={isDeveloper}
                placeholder="Örn: ABCD-1234"
                className="flex-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-2 font-mono text-sm uppercase text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-50"
              />
              <button
                type="button"
                disabled={addBusy || !addCodeInput.trim() || isDeveloper}
                onClick={() => void handleSendFriendRequest()}
                className="rounded-lg bg-[var(--kl-accent)] px-4 py-2 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-40 whitespace-nowrap"
              >
                {addBusy ? 'Gönderiliyor...' : 'İstek Gönder'}
              </button>
            </div>
            {addFeedback && (
              <p
                className={`mt-2.5 text-xs ${
                  addFeedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {addFeedback.text}
              </p>
            )}
          </div>

          {/* Pending Requests */}
          {(incomingPending.length > 0 || outgoingPending.length > 0) && (
            <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5 space-y-4">
              {incomingPending.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                    Gelen İstekler ({incomingPending.length})
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {incomingPending.map((req) => (
                      <li
                        key={req.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3.5 py-2.5"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CountryFlag code={req.fromCountry} className="h-3.5 w-5" />
                          <span className="truncate text-sm font-medium text-[#F1F5F9]">
                            {req.fromName}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            disabled={isDeveloper}
                            onClick={() => void acceptFriendRequest(req.id)}
                            className="inline-flex items-center gap-1 rounded-lg bg-[var(--kl-accent)] px-2.5 py-1.5 text-xs font-semibold text-[var(--kl-accent-ink)] disabled:opacity-50"
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Kabul Et</span>
                          </button>
                          <button
                            type="button"
                            disabled={isDeveloper}
                            onClick={() => void removeFriendRelation(req.id)}
                            aria-label="İsteği reddet"
                            className="rounded-lg border border-[var(--kl-border)] p-1.5 text-[#94A3B8] hover:text-rose-300 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {outgoingPending.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#94A3B8]">
                    Gönderilen İstekler ({outgoingPending.length})
                  </h3>
                  <ul className="mt-2.5 space-y-2">
                    {outgoingPending.map((req) => (
                      <li
                        key={req.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3.5 py-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <CountryFlag code={req.toCountry} className="h-3.5 w-5" />
                          <span className="truncate text-xs font-medium text-[#CBD5E1]">
                            {req.toName}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={isDeveloper}
                          onClick={() => void removeFriendRelation(req.id)}
                          className="text-[11px] font-medium text-[#94A3B8] hover:text-rose-300 disabled:opacity-50"
                        >
                          İptal Et
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Accepted Friends List */}
          <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#F1F5F9]">
              <UserCheck className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
              <span>Arkadaşlarım ({acceptedFriends.length})</span>
            </h2>

            {acceptedFriends.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[var(--kl-border)] bg-[var(--kl-bg)] p-5 text-center text-xs leading-relaxed text-[#94A3B8]">
                Henüz arkadaşın yok. Yukarıdan kendi kodunu kopyalayıp arkadaşına gönder veya onun kodunu yazarak ekle!
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {acceptedFriends.map((friend) => (
                  <li
                    key={friend.uid}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-3"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setProfileTarget({
                          uid: friend.uid,
                          displayName: friend.displayName,
                          countryCode: friend.countryCode,
                          requestId: friend.requestId,
                        })
                      }
                      className="flex min-w-0 items-center gap-2.5 text-left transition-opacity hover:opacity-85"
                    >
                      <CountryFlag code={friend.countryCode} className="h-4 w-6" />
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                          {friend.displayName}
                        </p>
                        <p className="text-[11px] text-[#94A3B8]">Profili gör</p>
                      </div>
                    </button>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          setProfileTarget({
                            uid: friend.uid,
                            displayName: friend.displayName,
                            countryCode: friend.countryCode,
                            requestId: friend.requestId,
                          })
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[var(--kl-border-hover)] hover:text-[#F1F5F9]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Profil</span>
                      </button>
                      <button
                        type="button"
                        disabled={roomBusy || isDeveloper}
                        onClick={() =>
                          void handleCreateRoom({ uid: friend.uid, name: friend.displayName })
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1.5 text-xs font-semibold text-emerald-300 border border-emerald-400/35 hover:bg-emerald-500/25 disabled:opacity-50"
                      >
                        <Gamepad2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Oyun Yap</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Right column: Collaborative Game Rooms */}
        <section className="space-y-5 lg:col-span-6">
          <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-bold text-[#F1F5F9]">
              <Gamepad2 className="h-4.5 w-4.5 text-emerald-400" aria-hidden="true" />
              <span>Yeni Ortak Oyun Odası</span>
            </h2>
            <p className="mt-1 text-xs text-[#94A3B8]">
              En fazla {MAX_ROOM_MEMBERS} arkadaşla aynı kodu düzenle, sohbette konuş ve canlı ekranda test et.
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="text-[11px] font-semibold text-[#94A3B8]">Oda Adı</label>
                <input
                  type="text"
                  value={roomTitleInput}
                  onChange={(e) => setRoomTitleInput(e.target.value.slice(0, 80))}
                  disabled={isDeveloper}
                  placeholder="Örn: Uzay Savaşları v2"
                  className="mt-1 w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-2 text-sm text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-50"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[#94A3B8]">Başlangıç Şablonu</label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => setSelectedTemplateId(e.target.value)}
                  disabled={isDeveloper}
                  className="mt-1 w-full rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-2 text-sm text-[#F1F5F9] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-50"
                >
                  {GAME_PROJECTS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title}
                    </option>
                  ))}
                  <option value="blank">Boş Başlangıç Şablonu</option>
                </select>
              </div>

              <button
                type="button"
                disabled={roomBusy || isDeveloper}
                onClick={() => void handleCreateRoom()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[var(--kl-accent)] px-4 py-2.5 text-sm font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{roomBusy ? 'Oda hazırlanıyor...' : 'Oda Oluştur ve Gir'}</span>
              </button>
            </div>

            <div className="mt-5 border-t border-[var(--kl-border)] pt-4">
              <label className="text-[11px] font-semibold text-[#94A3B8]">
                Oda Kodu ile Katıl
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={joinRoomInput}
                  onChange={(e) => setJoinRoomInput(e.target.value.toUpperCase())}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && joinRoomInput.trim()) {
                      void handleJoinRoom();
                    }
                  }}
                  disabled={isDeveloper}
                  placeholder="6 karakterli kod"
                  className="flex-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-3 py-2 font-mono text-sm uppercase text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-50"
                />
                <button
                  type="button"
                  disabled={roomBusy || !joinRoomInput.trim() || isDeveloper}
                  onClick={() => void handleJoinRoom()}
                  className="rounded-lg border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2 text-sm font-semibold text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)] disabled:opacity-40"
                >
                  Katıl
                </button>
              </div>
            </div>

            {roomFeedback && (
              <p
                className={`mt-3 text-xs ${
                  roomFeedback.kind === 'ok' ? 'text-emerald-300' : 'text-rose-300'
                }`}
              >
                {roomFeedback.text}
              </p>
            )}
          </div>

          {/* Active Rooms List */}
          <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-5">
            <h2 className="font-display text-lg font-bold text-[#F1F5F9]">
              Ortak Oyun Odalarım ({rooms.length})
            </h2>

            {rooms.length === 0 ? (
              <p className="mt-3 rounded-xl border border-dashed border-[var(--kl-border)] bg-[var(--kl-bg)] p-5 text-center text-xs text-[#94A3B8]">
                Henüz bir ortak oyun odan yok. Yukarıdan yeni bir oda oluşturup oda kodunu arkadaşına gönder!
              </p>
            ) : (
              <ul className="mt-3 space-y-2.5">
                {rooms.map((room) => (
                  <li key={room.roomId}>
                    <button
                      type="button"
                      onClick={() => setActiveRoomId(room.roomId)}
                      className="flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-3 text-left transition-colors hover:border-[var(--kl-border-hover)] hover:bg-[var(--kl-surface-alt)]"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[#F1F5F9]">
                          {room.title}
                        </p>
                        <p className="mt-0.5 text-[11px] text-[#94A3B8]">
                          Kod: <span className="font-mono text-[#CBD5E1]">{room.roomId}</span> ·{' '}
                          {room.memberUids.length}/{MAX_ROOM_MEMBERS} kişi · Son:{' '}
                          {room.lastEditorName} ({formatRelativeTimestamp(room.updatedAtMs)})
                        </p>
                      </div>
                      <ArrowRight className="h-4 w-4 shrink-0 text-[var(--kl-accent-text)]" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>

      <FriendProfileModal
        open={Boolean(profileTarget)}
        targetUid={profileTarget?.uid ?? null}
        fallbackName={profileTarget?.displayName ?? ''}
        fallbackCountry={profileTarget?.countryCode ?? 'TR'}
        isSelf={Boolean(profileTarget?.isSelf)}
        selfProfile={selfProfileSnapshot}
        isDeveloper={isDeveloper}
        onClose={() => setProfileTarget(null)}
        onSaveBio={profileTarget?.isSelf ? handleSaveMyBio : undefined}
        onStartCoopWithFriend={
          !profileTarget?.isSelf
            ? (uid, name) => void handleCreateRoom({ uid, name })
            : undefined
        }
        onRemoveFriend={
          profileTarget?.requestId
            ? async () => {
                if (profileTarget.requestId) {
                  await removeFriendRelation(profileTarget.requestId);
                }
              }
            : undefined
        }
      />
    </main>
  );
}
