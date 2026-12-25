import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import type { LeagueId } from '../utils/leagues';
import type { RankId } from '../utils/ranks';
import {
  FRIEND_CODE_PATTERN,
  MAX_ROOM_CODE_LENGTH,
  MAX_ROOM_MEMBERS,
  MAX_MESSAGE_LENGTH,
  ROOM_ID_PATTERN,
  generateFriendCode,
  generateRoomId,
  getFriendPairId,
  normalizeSocialCode,
  sanitizeBio,
  sanitizeCountryCode,
  sanitizeDisplayName,
  sanitizeRoomTitle,
} from '../utils/socialHelpers';

export interface FriendCodeRecord {
  code: string;
  uid: string;
  displayName: string;
  countryCode: string;
}

export interface FriendRequestRecord {
  id: string;
  fromUid: string;
  fromName: string;
  fromCountry: string;
  toUid: string;
  toName: string;
  toCountry: string;
  status: 'pending' | 'accepted';
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PublicProfileRecord {
  uid: string;
  displayName: string;
  friendCode: string;
  countryCode: string;
  xp: number;
  streak: number;
  bestStreak: number;
  completedLessonsCount: number;
  completedGamesCount: number;
  rankId: RankId;
  leagueId: LeagueId;
  hatId: string;
  outfitId: string;
  championWins: number;
  bio: string;
  updatedAtMs: number;
}

export interface CoopRoomRecord {
  roomId: string;
  title: string;
  baseProjectId: string;
  ownerUid: string;
  ownerName: string;
  memberUids: string[];
  code: string;
  canvasWidth: number;
  canvasHeight: number;
  lastEditorUid: string;
  lastEditorName: string;
  version: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CoopMemberRecord {
  uid: string;
  roomId: string;
  displayName: string;
  countryCode: string;
  lastActiveAtMs: number;
}

export interface CoopMessageRecord {
  id: string;
  roomId: string;
  senderUid: string;
  senderName: string;
  text: string;
  createdAtMs: number;
}

const VALID_RANKS: RankId[] = [
  'iron',
  'bronze',
  'silver',
  'gold',
  'platinum',
  'diamond',
  'ascendant',
  'immortal',
  'radiant',
];
const VALID_LEAGUES: LeagueId[] = [
  'bronze',
  'silver',
  'gold',
  'sapphire',
  'ruby',
  'emerald',
  'amethyst',
  'pearl',
  'obsidian',
  'diamond',
];

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return 0;
}

function clampInt(n: number, min: number, max: number): number {
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, Math.floor(n)));
}

function sanitizeSkinToken(token: string | undefined, fallback: string): string {
  const clean = (token ?? '').toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 32);
  return clean.length > 0 ? clean : fallback;
}

function parseFriendRequest(data: Record<string, unknown>, id: string): FriendRequestRecord | null {
  if (typeof data.fromUid !== 'string' || typeof data.toUid !== 'string') return null;
  if (data.status !== 'pending' && data.status !== 'accepted') return null;
  return {
    id,
    fromUid: data.fromUid,
    fromName: sanitizeDisplayName(typeof data.fromName === 'string' ? data.fromName : null),
    fromCountry: sanitizeCountryCode(typeof data.fromCountry === 'string' ? data.fromCountry : null),
    toUid: data.toUid,
    toName: sanitizeDisplayName(typeof data.toName === 'string' ? data.toName : null),
    toCountry: sanitizeCountryCode(typeof data.toCountry === 'string' ? data.toCountry : null),
    status: data.status,
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function parseCoopRoom(data: Record<string, unknown>, id: string): CoopRoomRecord | null {
  if (typeof data.ownerUid !== 'string' || typeof data.code !== 'string') return null;
  const memberUids = Array.isArray(data.memberUids)
    ? data.memberUids.filter((u): u is string => typeof u === 'string').slice(0, MAX_ROOM_MEMBERS)
    : [];
  if (memberUids.length === 0) return null;
  return {
    roomId: typeof data.roomId === 'string' ? data.roomId : id,
    title: sanitizeRoomTitle(typeof data.title === 'string' ? data.title : 'Ortak Oyun'),
    baseProjectId: typeof data.baseProjectId === 'string' ? data.baseProjectId : 'space-shooter-capstone',
    ownerUid: data.ownerUid,
    ownerName: sanitizeDisplayName(typeof data.ownerName === 'string' ? data.ownerName : null),
    memberUids,
    code: data.code.slice(0, MAX_ROOM_CODE_LENGTH),
    canvasWidth: clampInt(Number(data.canvasWidth ?? 560), 320, 960),
    canvasHeight: clampInt(Number(data.canvasHeight ?? 360), 240, 720),
    lastEditorUid: typeof data.lastEditorUid === 'string' ? data.lastEditorUid : data.ownerUid,
    lastEditorName: sanitizeDisplayName(typeof data.lastEditorName === 'string' ? data.lastEditorName : null),
    version: clampInt(Number(data.version ?? 1), 1, 10_000_000),
    createdAtMs: toMillis(data.createdAt),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

function parsePublicProfile(data: Record<string, unknown>, uid: string): PublicProfileRecord | null {
  if (typeof data.displayName !== 'string' || typeof data.friendCode !== 'string') return null;
  const rankId = VALID_RANKS.includes(data.rankId as RankId) ? (data.rankId as RankId) : 'iron';
  const leagueId = VALID_LEAGUES.includes(data.leagueId as LeagueId) ? (data.leagueId as LeagueId) : 'bronze';
  const streak = clampInt(Number(data.streak ?? 0), 0, 36_500);
  const bestStreak = Math.max(streak, clampInt(Number(data.bestStreak ?? 0), 0, 36_500));
  return {
    uid: typeof data.uid === 'string' ? data.uid : uid,
    displayName: sanitizeDisplayName(data.displayName),
    friendCode: normalizeSocialCode(data.friendCode),
    countryCode: sanitizeCountryCode(typeof data.countryCode === 'string' ? data.countryCode : 'TR'),
    xp: clampInt(Number(data.xp ?? 0), 0, 1_000_000),
    streak,
    bestStreak,
    completedLessonsCount: clampInt(Number(data.completedLessonsCount ?? 0), 0, 810),
    completedGamesCount: clampInt(Number(data.completedGamesCount ?? 0), 0, 50),
    rankId,
    leagueId,
    hatId: sanitizeSkinToken(typeof data.hatId === 'string' ? data.hatId : undefined, 'headphones'),
    outfitId: sanitizeSkinToken(typeof data.outfitId === 'string' ? data.outfitId : undefined, 'jersey'),
    championWins: clampInt(Number(data.championWins ?? 0), 0, 1_000),
    bio: sanitizeBio(typeof data.bio === 'string' ? data.bio : ''),
    updatedAtMs: toMillis(data.updatedAt),
  };
}

export async function ensureFriendCode(user: User, countryCode: string): Promise<string> {
  const code = generateFriendCode(user.uid);
  const path = `friendCodes/${code}`;
  const ref = doc(db, 'friendCodes', code);
  try {
    const snap = await getDoc(ref);
    const payload = {
      code,
      uid: user.uid,
      displayName: sanitizeDisplayName(user.displayName),
      countryCode: sanitizeCountryCode(countryCode),
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, payload);
    } else if (snap.data().uid === user.uid) {
      await updateDoc(ref, {
        displayName: payload.displayName,
        countryCode: payload.countryCode,
        updatedAt: serverTimestamp(),
      });
    }
    return code;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function syncPublicProfile(
  user: User,
  input: {
    countryCode: string;
    xp: number;
    streak: number;
    bestStreak: number;
    completedLessonsCount: number;
    completedGamesCount: number;
    rankId: RankId;
    leagueId: LeagueId;
    hatId: string;
    outfitId: string;
    championWins: number;
    bio?: string;
  },
): Promise<void> {
  const path = `publicProfiles/${user.uid}`;
  const ref = doc(db, 'publicProfiles', user.uid);
  const friendCode = generateFriendCode(user.uid);
  const streak = clampInt(input.streak, 0, 36_500);
  const bestStreak = Math.max(streak, clampInt(input.bestStreak, 0, 36_500));

  try {
    const snap = await getDoc(ref);
    const sharedFields = {
      displayName: sanitizeDisplayName(user.displayName),
      friendCode,
      countryCode: sanitizeCountryCode(input.countryCode),
      xp: clampInt(input.xp, 0, 1_000_000),
      streak,
      bestStreak,
      completedLessonsCount: clampInt(input.completedLessonsCount, 0, 810),
      completedGamesCount: clampInt(input.completedGamesCount, 0, 50),
      rankId: VALID_RANKS.includes(input.rankId) ? input.rankId : 'iron',
      leagueId: VALID_LEAGUES.includes(input.leagueId) ? input.leagueId : 'bronze',
      hatId: sanitizeSkinToken(input.hatId, 'headphones'),
      outfitId: sanitizeSkinToken(input.outfitId, 'jersey'),
      championWins: clampInt(input.championWins, 0, 1_000),
      bio:
        input.bio !== undefined
          ? sanitizeBio(input.bio)
          : snap.exists() && typeof snap.data().bio === 'string'
            ? sanitizeBio(snap.data().bio)
            : '',
      updatedAt: serverTimestamp(),
    };
    if (!snap.exists()) {
      await setDoc(ref, { uid: user.uid, ...sharedFields });
    } else {
      await updateDoc(ref, sharedFields);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadPublicProfile(uid: string): Promise<PublicProfileRecord | null> {
  const path = `publicProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'publicProfiles', uid));
    if (!snap.exists()) return null;
    return parsePublicProfile(snap.data() as Record<string, unknown>, uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function lookupFriendCode(rawCode: string): Promise<FriendCodeRecord | null> {
  const code = normalizeSocialCode(rawCode);
  if (!FRIEND_CODE_PATTERN.test(code)) {
    throw new Error('Geçersiz arkadaş kodu. Örnek: ABCD-1234');
  }
  const path = `friendCodes/${code}`;
  try {
    const snap = await getDoc(doc(db, 'friendCodes', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    if (typeof data.uid !== 'string') return null;
    return {
      code,
      uid: data.uid,
      displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : null),
      countryCode: sanitizeCountryCode(typeof data.countryCode === 'string' ? data.countryCode : 'TR'),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function sendFriendRequestByCode(
  user: User,
  myCountryCode: string,
  rawCode: string,
): Promise<{ targetName: string; alreadyConnected?: boolean }> {
  const target = await lookupFriendCode(rawCode);
  if (!target) {
    throw new Error('Bu arkadaş koduna sahip bir kullanıcı bulunamadı.');
  }
  if (target.uid === user.uid) {
    throw new Error('Kendi arkadaş kodunu ekleyemezsin.');
  }
  const pairId = getFriendPairId(user.uid, target.uid);
  const path = `friendRequests/${pairId}`;
  const ref = doc(db, 'friendRequests', pairId);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      return { targetName: target.displayName, alreadyConnected: true };
    }
    await setDoc(ref, {
      id: pairId,
      fromUid: user.uid,
      fromName: sanitizeDisplayName(user.displayName),
      fromCountry: sanitizeCountryCode(myCountryCode),
      toUid: target.uid,
      toName: target.displayName,
      toCountry: target.countryCode,
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { targetName: target.displayName };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function acceptFriendRequest(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await updateDoc(doc(db, 'friendRequests', requestId), {
      status: 'accepted',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeFriendRelation(requestId: string): Promise<void> {
  const path = `friendRequests/${requestId}`;
  try {
    await deleteDoc(doc(db, 'friendRequests', requestId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeFriendRequests(
  uid: string,
  onChange: (records: FriendRequestRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const incomingMap = new Map<string, FriendRequestRecord>();
  const outgoingMap = new Map<string, FriendRequestRecord>();

  const emit = () => {
    const merged = new Map<string, FriendRequestRecord>();
    incomingMap.forEach((v, k) => merged.set(k, v));
    outgoingMap.forEach((v, k) => merged.set(k, v));
    const list = Array.from(merged.values()).sort((a, b) => b.updatedAtMs - a.updatedAtMs);
    onChange(list);
  };

  const incomingQ = query(
    collection(db, 'friendRequests'),
    where('toUid', '==', uid),
    limit(40),
  );
  const outgoingQ = query(
    collection(db, 'friendRequests'),
    where('fromUid', '==', uid),
    limit(40),
  );

  const unsubIn = onSnapshot(
    incomingQ,
    (snap) => {
      incomingMap.clear();
      snap.forEach((d) => {
        const parsed = parseFriendRequest(d.data() as Record<string, unknown>, d.id);
        if (parsed) incomingMap.set(d.id, parsed);
      });
      emit();
    },
    (error) => {
      onError?.(error);
    },
  );

  const unsubOut = onSnapshot(
    outgoingQ,
    (snap) => {
      outgoingMap.clear();
      snap.forEach((d) => {
        const parsed = parseFriendRequest(d.data() as Record<string, unknown>, d.id);
        if (parsed) outgoingMap.set(d.id, parsed);
      });
      emit();
    },
    (error) => {
      onError?.(error);
    },
  );

  return () => {
    unsubIn();
    unsubOut();
  };
}

export async function createCoopRoom(
  user: User,
  countryCode: string,
  options: {
    title: string;
    baseProjectId: string;
    starterCode: string;
    canvasWidth?: number;
    canvasHeight?: number;
    initialFriendUid?: string;
  },
): Promise<CoopRoomRecord> {
  const roomId = generateRoomId(6);
  const path = `coopRooms/${roomId}`;
  const safeTitle = sanitizeRoomTitle(options.title);
  const safeCode = options.starterCode.slice(0, MAX_ROOM_CODE_LENGTH);
  const displayName = sanitizeDisplayName(user.displayName);
  const canvasWidth = clampInt(options.canvasWidth ?? 560, 320, 960);
  const canvasHeight = clampInt(options.canvasHeight ?? 360, 240, 720);

  try {
    await setDoc(doc(db, 'coopRooms', roomId), {
      roomId,
      title: safeTitle,
      baseProjectId: options.baseProjectId.slice(0, 40),
      ownerUid: user.uid,
      ownerName: displayName,
      memberUids: [user.uid],
      code: safeCode,
      canvasWidth,
      canvasHeight,
      lastEditorUid: user.uid,
      lastEditorName: displayName,
      version: 1,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await upsertRoomMemberPresence(roomId, user, countryCode);

    if (options.initialFriendUid && options.initialFriendUid !== user.uid) {
      await inviteFriendToRoom(roomId, [user.uid], options.initialFriendUid);
    }

    return {
      roomId,
      title: safeTitle,
      baseProjectId: options.baseProjectId,
      ownerUid: user.uid,
      ownerName: displayName,
      memberUids: options.initialFriendUid && options.initialFriendUid !== user.uid
        ? [user.uid, options.initialFriendUid]
        : [user.uid],
      code: safeCode,
      canvasWidth,
      canvasHeight,
      lastEditorUid: user.uid,
      lastEditorName: displayName,
      version: 1,
      createdAtMs: Date.now(),
      updatedAtMs: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function joinCoopRoomByCode(
  user: User,
  countryCode: string,
  rawRoomId: string,
): Promise<CoopRoomRecord> {
  const roomId = normalizeSocialCode(rawRoomId);
  if (!ROOM_ID_PATTERN.test(roomId)) {
    throw new Error('Geçersiz oda kodu. 6 karakterli kodu kontrol et.');
  }
  const path = `coopRooms/${roomId}`;
  const ref = doc(db, 'coopRooms', roomId);
  try {
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      throw new Error('Bu kodla açılmış bir ortak oyun odası bulunamadı.');
    }
    const room = parseCoopRoom(snap.data() as Record<string, unknown>, snap.id);
    if (!room) {
      throw new Error('Oda verisi okunamadı.');
    }
    if (!room.memberUids.includes(user.uid)) {
      if (room.memberUids.length >= MAX_ROOM_MEMBERS) {
        throw new Error(`Bu oda dolu (en fazla ${MAX_ROOM_MEMBERS} kişi).`);
      }
      const nextMembers = [...room.memberUids, user.uid];
      await updateDoc(ref, {
        memberUids: nextMembers,
        updatedAt: serverTimestamp(),
      });
      room.memberUids = nextMembers;
    }
    await upsertRoomMemberPresence(roomId, user, countryCode);
    return room;
  } catch (error) {
    if (error instanceof Error && !error.message.includes('Firestore') && !error.message.includes('permission')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function inviteFriendToRoom(
  roomId: string,
  currentMemberUids: string[],
  friendUid: string,
): Promise<void> {
  if (currentMemberUids.includes(friendUid)) return;
  if (currentMemberUids.length >= MAX_ROOM_MEMBERS) {
    throw new Error(`Bir odada en fazla ${MAX_ROOM_MEMBERS} kişi olabilir.`);
  }
  const path = `coopRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'coopRooms', roomId), {
      memberUids: [...currentMemberUids, friendUid],
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeMemberFromRoom(
  roomId: string,
  currentMemberUids: string[],
  targetUid: string,
): Promise<void> {
  const path = `coopRooms/${roomId}`;
  const nextMembers = currentMemberUids.filter((u) => u !== targetUid);
  if (nextMembers.length === 0) return;
  try {
    await updateDoc(doc(db, 'coopRooms', roomId), {
      memberUids: nextMembers,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCoopRoom(roomId: string): Promise<void> {
  const path = `coopRooms/${roomId}`;
  try {
    await deleteDoc(doc(db, 'coopRooms', roomId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateCoopRoomCode(
  roomId: string,
  user: User,
  code: string,
  nextVersion: number,
): Promise<void> {
  const path = `coopRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'coopRooms', roomId), {
      code: code.slice(0, MAX_ROOM_CODE_LENGTH),
      lastEditorUid: user.uid,
      lastEditorName: sanitizeDisplayName(user.displayName),
      version: Math.max(1, Math.floor(nextVersion)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateCoopRoomTitle(roomId: string, title: string): Promise<void> {
  const path = `coopRooms/${roomId}`;
  try {
    await updateDoc(doc(db, 'coopRooms', roomId), {
      title: sanitizeRoomTitle(title),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function upsertRoomMemberPresence(
  roomId: string,
  user: User,
  countryCode: string,
): Promise<void> {
  const path = `coopRooms/${roomId}/members/${user.uid}`;
  const ref = doc(db, 'coopRooms', roomId, 'members', user.uid);
  try {
    await setDoc(ref, {
      uid: user.uid,
      roomId,
      displayName: sanitizeDisplayName(user.displayName),
      countryCode: sanitizeCountryCode(countryCode),
      lastActiveAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function sendCoopMessage(
  roomId: string,
  user: User,
  rawText: string,
): Promise<void> {
  const text = rawText.trim().slice(0, MAX_MESSAGE_LENGTH);
  if (!text) return;
  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const path = `coopRooms/${roomId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'coopRooms', roomId, 'messages', messageId), {
      id: messageId,
      roomId,
      senderUid: user.uid,
      senderName: sanitizeDisplayName(user.displayName),
      text,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteCoopMessage(roomId: string, messageId: string): Promise<void> {
  const path = `coopRooms/${roomId}/messages/${messageId}`;
  try {
    await deleteDoc(doc(db, 'coopRooms', roomId, 'messages', messageId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeMyCoopRooms(
  uid: string,
  onChange: (rooms: CoopRoomRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'coopRooms'),
    where('memberUids', 'array-contains', uid),
    limit(20),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CoopRoomRecord[] = [];
      snap.forEach((d) => {
        const parsed = parseCoopRoom(d.data() as Record<string, unknown>, d.id);
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      onChange(list);
    },
    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeCoopRoom(
  roomId: string,
  onChange: (room: CoopRoomRecord | null) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  return onSnapshot(
    doc(db, 'coopRooms', roomId),
    (snap) => {
      if (!snap.exists()) {
        onChange(null);
        return;
      }
      onChange(parseCoopRoom(snap.data() as Record<string, unknown>, snap.id));
    },
    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeCoopMembers(
  roomId: string,
  onChange: (members: CoopMemberRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'coopRooms', roomId, 'members'),
    where('roomId', '==', roomId),
    limit(MAX_ROOM_MEMBERS),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CoopMemberRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (typeof data.uid !== 'string') return;
        list.push({
          uid: data.uid,
          roomId,
          displayName: sanitizeDisplayName(typeof data.displayName === 'string' ? data.displayName : null),
          countryCode: sanitizeCountryCode(typeof data.countryCode === 'string' ? data.countryCode : 'TR'),
          lastActiveAtMs: toMillis(data.lastActiveAt),
        });
      });
      list.sort((a, b) => b.lastActiveAtMs - a.lastActiveAtMs);
      onChange(list);
    },
    (error) => {
      onError?.(error);
    },
  );
}

export function subscribeCoopMessages(
  roomId: string,
  onChange: (messages: CoopMessageRecord[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const q = query(
    collection(db, 'coopRooms', roomId, 'messages'),
    where('roomId', '==', roomId),
    orderBy('createdAt', 'desc'),
    limit(40),
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: CoopMessageRecord[] = [];
      snap.forEach((d) => {
        const data = d.data();
        if (typeof data.text !== 'string' || typeof data.senderUid !== 'string') return;
        list.push({
          id: d.id,
          roomId,
          senderUid: data.senderUid,
          senderName: sanitizeDisplayName(typeof data.senderName === 'string' ? data.senderName : null),
          text: data.text.slice(0, MAX_MESSAGE_LENGTH),
          createdAtMs: toMillis(data.createdAt),
        });
      });
      list.reverse();
      onChange(list);
    },
    (error) => {
      onError?.(error);
    },
  );
}
