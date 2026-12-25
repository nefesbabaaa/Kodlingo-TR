import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Code2,
  Copy,
  Download,
  LogOut,
  MessageSquare,
  Play,
  Send,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import {
  deleteCoopMessage,
  deleteCoopRoom,
  inviteFriendToRoom,
  removeMemberFromRoom,
  sendCoopMessage,
  subscribeCoopMembers,
  subscribeCoopMessages,
  subscribeCoopRoom,
  updateCoopRoomCode,
  upsertRoomMemberPresence,
  type CoopMemberRecord,
  type CoopMessageRecord,
  type CoopRoomRecord,
} from '../services/socialService';
import { buildGameHtmlDocument } from '../utils/gameSandbox';
import {
  MAX_MESSAGE_LENGTH,
  MAX_ROOM_MEMBERS,
  formatRelativeTimestamp,
} from '../utils/socialHelpers';
import { CountryFlag } from './OwlMascot';

export interface AcceptedFriendSummary {
  requestId: string;
  uid: string;
  displayName: string;
  countryCode: string;
}

interface CoopRoomViewProps {
  roomId: string;
  user: User;
  countryCode: string;
  acceptedFriends: AcceptedFriendSummary[];
  isDeveloper?: boolean;
  onViewFriendProfile: (friend: { uid: string; displayName: string; countryCode: string }) => void;
  onBack: () => void;
}

type SideTab = 'code' | 'chat' | 'team';

export function CoopRoomView({
  roomId,
  user,
  countryCode,
  acceptedFriends,
  isDeveloper = false,
  onViewFriendProfile,
  onBack,
}: CoopRoomViewProps) {
  const [room, setRoom] = useState<CoopRoomRecord | null>(null);
  const [members, setMembers] = useState<CoopMemberRecord[]>([]);
  const [messages, setMessages] = useState<CoopMessageRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [roomError, setRoomError] = useState<string | null>(null);

  const [code, setCode] = useState('');
  const [runCode, setRunCode] = useState('');
  const [runNonce, setRunNonce] = useState(0);
  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [activeTab, setActiveTab] = useState<SideTab>('code');
  const [copiedRoomId, setCopiedRoomId] = useState(false);

  const [chatDraft, setChatDraft] = useState('');
  const [sendingMsg, setSendingMsg] = useState(false);
  const [confirmDanger, setConfirmDanger] = useState(false);
  const [inviteBusyUid, setInviteBusyUid] = useState<string | null>(null);

  const gutterRef = useRef<HTMLDivElement>(null);
  const saveTimerRef = useRef<number | null>(null);
  const lastLocalCodeRef = useRef<string | null>(null);
  const lastLocalSaveAtRef = useRef<number>(0);
  const roomVersionRef = useRef<number>(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Subscribe to room doc, members presence, and chat messages
  useEffect(() => {
    setLoading(true);
    setRoomError(null);

    const unsubRoom = subscribeCoopRoom(
      roomId,
      (nextRoom) => {
        setLoading(false);
        if (!nextRoom) {
          setRoom(null);
          setRoomError('Bu ortak oyun odası silinmiş veya erişim iznin yok.');
          return;
        }
        setRoom(nextRoom);
        roomVersionRef.current = nextRoom.version;

        // Echo guard: ignore remote snapshot if user just typed locally in last 2s
        const recentlyEditedLocally = Date.now() - lastLocalSaveAtRef.current < 2200;
        const isEcho = lastLocalCodeRef.current === nextRoom.code;
        if (!recentlyEditedLocally || isEcho || code === '') {
          setCode(nextRoom.code);
          setRunCode((prev) => {
            if (prev === '' || nextRoom.lastEditorUid !== user.uid) {
              return nextRoom.code;
            }
            return prev;
          });
        }
      },
      () => {
        setLoading(false);
        setRoomError('Odaya bağlanırken bir sorun oluştu.');
      },
    );

    const unsubMembers = subscribeCoopMembers(roomId, setMembers);
    const unsubMessages = subscribeCoopMessages(roomId, setMessages);

    if (!isDeveloper) {
      void upsertRoomMemberPresence(roomId, user, countryCode).catch(() => {
        // Non-fatal if presence ping lags
      });
    }

    return () => {
      unsubRoom();
      unsubMembers();
      unsubMessages();
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, [roomId, user.uid, countryCode, isDeveloper]);

  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, activeTab]);

  const scheduleCodeSave = (nextCode: string) => {
    if (isDeveloper) return;
    if (saveTimerRef.current !== null) {
      window.clearTimeout(saveTimerRef.current);
    }
    setSaveState('saving');
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        lastLocalCodeRef.current = nextCode;
        const nextVersion = roomVersionRef.current + 1;
        await updateCoopRoomCode(roomId, user, nextCode, nextVersion);
        roomVersionRef.current = nextVersion;
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    }, 1050);
  };

  const handleCodeChange = (nextCode: string) => {
    lastLocalSaveAtRef.current = Date.now();
    lastLocalCodeRef.current = nextCode;
    setCode(nextCode);
    scheduleCodeSave(nextCode);
  };

  const handleRun = () => {
    setRunCode(code);
    setRunNonce((n) => n + 1);
  };

  const handleEditorKeyDown = (e: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
    }
  };

  const handleCopyRoomCode = async () => {
    try {
      await navigator.clipboard.writeText(roomId);
      setCopiedRoomId(true);
      window.setTimeout(() => setCopiedRoomId(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleSendMessage = async () => {
    const trimmed = chatDraft.trim();
    if (!trimmed || sendingMsg || isDeveloper) return;
    setSendingMsg(true);
    setChatDraft('');
    try {
      await sendCoopMessage(roomId, user, trimmed);
    } catch {
      setChatDraft(trimmed);
      setRoomError('Mesaj gönderilemedi.');
    } finally {
      setSendingMsg(false);
    }
  };

  const handleInviteFriend = async (friendUid: string) => {
    if (!room || isDeveloper) return;
    setInviteBusyUid(friendUid);
    setRoomError(null);
    try {
      await inviteFriendToRoom(room.roomId, room.memberUids, friendUid);
    } catch (err) {
      setRoomError(err instanceof Error ? err.message : 'Arkadaş davet edilemedi.');
    } finally {
      setInviteBusyUid(null);
    }
  };

  const handleLeaveOrDelete = async () => {
    if (!room || isDeveloper) return;
    try {
      if (room.ownerUid === user.uid) {
        await deleteCoopRoom(room.roomId);
      } else {
        await removeMemberFromRoom(room.roomId, room.memberUids, user.uid);
      }
      onBack();
    } catch {
      setRoomError('İşlem sırasında bir sorun oluştu.');
    }
  };

  const lineCount = Math.max(1, code.split('\n').length);
  const liveDoc = buildGameHtmlDocument(runCode, {
    width: room?.canvasWidth ?? 560,
    height: room?.canvasHeight ?? 360,
    title: room?.title ?? 'Ortak Oyun',
  });

  if (loading) {
    return (
      <main className="mx-auto w-full max-w-[1280px] px-5 py-16 text-center text-sm text-[#94A3B8]">
        Ortak oyun odası yükleniyor...
      </main>
    );
  }

  if (!room) {
    return (
      <main className="mx-auto w-full max-w-[760px] px-5 py-16">
        <div className="rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] p-8 text-center">
          <XCircle className="mx-auto h-10 w-10 text-rose-400" aria-hidden="true" />
          <h1 className="mt-3 font-display text-xl font-bold text-[#F1F5F9]">Oda Açılamadı</h1>
          <p className="mt-2 text-sm text-[#94A3B8]">{roomError ?? 'Oda bulunamadı.'}</p>
          <button
            type="button"
            onClick={onBack}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[var(--kl-accent)] px-4 py-2 text-sm font-semibold text-[var(--kl-accent-ink)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Arkadaşlara Dön</span>
          </button>
        </div>
      </main>
    );
  }

  const isOwner = room.ownerUid === user.uid;
  const invitableFriends = acceptedFriends.filter((f) => !room.memberUids.includes(f.uid));

  return (
    <main className="mx-auto w-full max-w-[1380px] px-4 pb-16 pt-5 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-3 border-b border-[var(--kl-border)] pb-4 md:flex-row md:items-center md:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#94A3B8]">
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1 hover:text-[#F1F5F9]"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Arkadaşlar</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono">
              {room.memberUids.length} / {MAX_ROOM_MEMBERS} kişi
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Son düzenleyen: <strong className="text-[#E2E8F0]">{room.lastEditorName}</strong>{' '}
              ({formatRelativeTimestamp(room.updatedAtMs)})
            </span>
          </div>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#F1F5F9]">{room.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void handleCopyRoomCode()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-2 font-mono text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)]"
            title="Oda kodunu kopyala ve arkadaşına gönder"
          >
            <span>Kod: {room.roomId}</span>
            {copiedRoomId ? (
              <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              const html = buildGameHtmlDocument(code, {
                width: room.canvasWidth,
                height: room.canvasHeight,
                title: room.title,
                standalone: true,
              });
              const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const link = document.createElement('a');
              link.href = url;
              link.download = `kodlingo-${room.roomId.toLowerCase()}.html`;
              document.body.appendChild(link);
              link.click();
              document.body.removeChild(link);
              window.setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-2 text-xs font-semibold text-[#E2E8F0] transition-colors hover:border-[var(--kl-border-hover)]"
          >
            <Download className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
            <span>İndir (.html)</span>
          </button>

          <button
            type="button"
            onClick={handleRun}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--kl-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--kl-accent-ink)] transition-opacity hover:opacity-90"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Oyunu Çalıştır</span>
          </button>
        </div>
      </div>

      {isDeveloper && (
        <div className="mt-4 rounded-xl border border-amber-400/35 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200">
          Geliştirici modundasın: ortak oda kodu ve sohbet değişiklikleri güvenlik amacıyla buluta gönderilmez.
        </div>
      )}

      {roomError && (
        <div className="mt-4 rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
          {roomError}
        </div>
      )}

      {/* Split Workspace */}
      <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Live Playable Game Canvas */}
        <section className="lg:col-span-5">
          <div className="overflow-hidden rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)]">
            <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-4 py-2.5 text-xs">
              <span className="font-semibold text-[#E2E8F0]">Ortak Canlı Önizleme</span>
              <span className="font-mono text-[#94A3B8]">
                {saveState === 'saving'
                  ? 'Eşitleniyor...'
                  : saveState === 'saved'
                    ? 'Buluta kaydedildi'
                    : saveState === 'error'
                      ? 'Kayıt hatası'
                      : `v${room.version}`}
              </span>
            </div>
            <div className="bg-[#071521] p-2">
              <iframe
                key={`${roomId}-${runNonce}`}
                title={`${room.title} canlı oyun önizlemesi`}
                srcDoc={liveDoc}
                sandbox="allow-scripts"
                className="h-[360px] w-full rounded-lg border border-[var(--kl-border)] bg-[#071521]"
              />
            </div>
            <p className="border-t border-[var(--kl-border)] px-4 py-2 text-[11px] text-[#94A3B8]">
              Tuşların çalışması için oyun alanına tıkla. Arkadaşın kodu kaydettiğinde burada “Oyunu Çalıştır” ile anında test edebilirsin.
            </p>
          </div>
        </section>

        {/* Right: Code / Chat / Team Panel */}
        <section className="flex flex-col overflow-hidden rounded-2xl border border-[var(--kl-border)] bg-[var(--kl-surface)] lg:col-span-7">
          <div className="flex items-center justify-between border-b border-[var(--kl-border)] px-3 py-2">
            <div className="inline-flex items-center gap-1 rounded-lg bg-[var(--kl-bg)] p-1">
              {(
                [
                  { id: 'code', label: 'Ortak Kod', icon: Code2 },
                  { id: 'chat', label: `Sohbet (${messages.length})`, icon: MessageSquare },
                  { id: 'team', label: `Ekip (${room.memberUids.length})`, icon: Users },
                ] as const
              ).map((tab) => {
                const Icon = tab.icon;
                const active = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? 'bg-[var(--kl-surface-alt)] text-[#F1F5F9]'
                        : 'text-[#94A3B8] hover:text-[#F1F5F9]'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
            <span className="hidden text-[11px] text-[#64748B] sm:inline">
              Ctrl+Enter: Çalıştır
            </span>
          </div>

          {activeTab === 'code' && (
            <div className="flex h-[460px] bg-[#0B1220]">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-11 shrink-0 select-none overflow-hidden border-r border-[var(--kl-border)] bg-[#080F1B] py-3 pr-2.5 text-right font-mono text-xs leading-6 text-[#475569]"
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                value={code}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                onScroll={(e) => {
                  if (gutterRef.current) {
                    gutterRef.current.scrollTop = e.currentTarget.scrollTop;
                  }
                }}
                spellCheck={false}
                aria-label="Ortak oyun kodu editörü"
                className="flex-1 resize-none bg-transparent p-3 font-mono text-xs leading-6 text-[#E2E8F0] focus:outline-none kod-scroll"
              />
            </div>
          )}

          {activeTab === 'chat' && (
            <div className="flex h-[460px] flex-col">
              <div className="flex-1 space-y-2.5 overflow-y-auto p-4 kod-scroll">
                {messages.length === 0 ? (
                  <p className="py-12 text-center text-sm text-[#64748B]">
                    Henüz mesaj yok. Arkadaşına ilk mesajı yazıp oyun fikrini paylaş!
                  </p>
                ) : (
                  messages.map((msg) => {
                    const isMine = msg.senderUid === user.uid;
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isMine ? 'items-end' : 'items-start'}`}
                      >
                        <div
                          className={`group relative max-w-[82%] rounded-xl border px-3.5 py-2 ${
                            isMine
                              ? 'border-emerald-500/35 bg-emerald-500/15 text-[#F1F5F9]'
                              : 'border-[var(--kl-border)] bg-[var(--kl-bg)] text-[#E2E8F0]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-3 text-[10px] text-[#94A3B8]">
                            <span className="font-semibold text-[#CBD5E1]">{msg.senderName}</span>
                            <span>{formatRelativeTimestamp(msg.createdAtMs)}</span>
                          </div>
                          <p className="mt-1 whitespace-pre-wrap break-words text-xs leading-relaxed">
                            {msg.text}
                          </p>
                          {(isMine || isOwner) && !isDeveloper && (
                            <button
                              type="button"
                              onClick={() => void deleteCoopMessage(room.roomId, msg.id)}
                              aria-label="Mesajı sil"
                              className="absolute -top-2 -right-2 hidden rounded-full border border-[var(--kl-border)] bg-[var(--kl-surface)] p-1 text-[#94A3B8] hover:text-rose-300 group-hover:block"
                            >
                              <Trash2 className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
                <div ref={messagesEndRef} />
              </div>

              <div className="flex items-center gap-2 border-t border-[var(--kl-border)] bg-[var(--kl-bg)] p-3">
                <input
                  type="text"
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value.slice(0, MAX_MESSAGE_LENGTH))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey) {
                      e.preventDefault();
                      void handleSendMessage();
                    }
                  }}
                  disabled={isDeveloper}
                  placeholder="Oyun hakkında mesaj yaz..."
                  className="flex-1 rounded-lg border border-[var(--kl-border)] bg-[var(--kl-surface)] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[var(--kl-accent)] focus:outline-none disabled:opacity-60"
                />
                <button
                  type="button"
                  disabled={!chatDraft.trim() || sendingMsg || isDeveloper}
                  onClick={() => void handleSendMessage()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--kl-accent)] px-3.5 py-2 text-xs font-semibold text-[var(--kl-accent-ink)] disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Gönder</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'team' && (
            <div className="h-[460px] space-y-5 overflow-y-auto p-5 kod-scroll">
              <div>
                <h3 className="text-sm font-bold text-[#F1F5F9]">
                  Odadaki Geliştiriciler ({room.memberUids.length}/{MAX_ROOM_MEMBERS})
                </h3>
                <ul className="mt-3 space-y-2">
                  {room.memberUids.map((uid) => {
                    const m = members.find((x) => x.uid === uid);
                    const name = m?.displayName ?? (uid === room.ownerUid ? room.ownerName : 'Üye');
                    const flag = m?.countryCode ?? 'TR';
                    return (
                      <li
                        key={uid}
                        className="flex items-center justify-between rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2.5"
                      >
                        <button
                          type="button"
                          onClick={() => onViewFriendProfile({ uid, displayName: name, countryCode: flag })}
                          className="flex items-center gap-2.5 text-left hover:opacity-90"
                        >
                          <CountryFlag code={flag} className="h-3.5 w-5" />
                          <div>
                            <p className="text-xs font-semibold text-[#F1F5F9]">
                              {name} {uid === room.ownerUid ? '· Kurucu' : ''}
                            </p>
                            <p className="text-[10px] text-[#94A3B8]">
                              {m ? `Son aktif: ${formatRelativeTimestamp(m.lastActiveAtMs)}` : 'Davet edildi'}
                            </p>
                          </div>
                        </button>
                        {isOwner && uid !== room.ownerUid && !isDeveloper && (
                          <button
                            type="button"
                            onClick={() => void removeMemberFromRoom(room.roomId, room.memberUids, uid)}
                            className="text-[11px] font-medium text-[#94A3B8] hover:text-rose-300"
                          >
                            Çıkar
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>

              {isOwner && invitableFriends.length > 0 && room.memberUids.length < MAX_ROOM_MEMBERS && (
                <div className="border-t border-[var(--kl-border)] pt-4">
                  <h3 className="text-sm font-bold text-[#F1F5F9]">Arkadaşlarını Davet Et</h3>
                  <div className="mt-2.5 space-y-2">
                    {invitableFriends.map((friend) => (
                      <div
                        key={friend.uid}
                        className="flex items-center justify-between rounded-xl border border-[var(--kl-border)] bg-[var(--kl-bg)] px-4 py-2"
                      >
                        <div className="flex items-center gap-2.5">
                          <CountryFlag code={friend.countryCode} className="h-3.5 w-5" />
                          <span className="text-xs font-medium text-[#F1F5F9]">
                            {friend.displayName}
                          </span>
                        </div>
                        <button
                          type="button"
                          disabled={inviteBusyUid === friend.uid || isDeveloper}
                          onClick={() => void handleInviteFriend(friend.uid)}
                          className="inline-flex items-center gap-1 rounded-lg border border-emerald-400/35 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 disabled:opacity-50"
                        >
                          <UserPlus className="h-3 w-3" aria-hidden="true" />
                          <span>Ekle</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="border-t border-[var(--kl-border)] pt-4">
                {confirmDanger ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-rose-200">
                      {isOwner ? 'Odayı kalıcı olarak silmek istiyor musun?' : 'Bu odadan ayrılmak istiyor musun?'}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleLeaveOrDelete()}
                      className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-500"
                    >
                      Onayla
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDanger(false)}
                      className="rounded-lg border border-[var(--kl-border)] px-3 py-1.5 text-xs font-medium text-[#94A3B8]"
                    >
                      Vazgeç
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={isDeveloper}
                    onClick={() => setConfirmDanger(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 px-3 py-1.5 text-xs font-medium text-rose-300 transition-colors hover:bg-rose-500/10 disabled:opacity-50"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{isOwner ? 'Odayı Sil' : 'Odadan Ayrıl'}</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
