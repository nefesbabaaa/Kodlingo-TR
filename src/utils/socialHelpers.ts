const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const MAX_ROOM_MEMBERS = 6;
export const MAX_ROOM_CODE_LENGTH = 25_000;
export const MAX_ROOM_TITLE_LENGTH = 80;
export const MAX_MESSAGE_LENGTH = 400;
export const MAX_BIO_LENGTH = 160;
export const MAX_DISPLAY_NAME_LENGTH = 80;

export const FRIEND_CODE_PATTERN = /^[A-Z0-9]{6,12}$/;
export const ROOM_ID_PATTERN = /^[A-Z0-9]{6,12}$/;
export const COUNTRY_CODE_PATTERN = /^[A-Z]{2,4}$/;
export const ID_PATTERN = /^[a-zA-Z0-9_\-]+$/;

/**
 * Computes a deterministic 8-character friend code from a Firebase Auth UID.
 * Avoids ambiguous characters (0/O, 1/I) so players can share it easily.
 */
export function generateFriendCode(uid: string): string {
  const safe = uid.trim() || 'kodlingo';
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < safe.length; i++) {
    const ch = safe.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i * 31;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const chars: string[] = [];
  for (let i = 0; i < 8; i++) {
    const mix = (i < 4 ? h1 >>> (i * 8) : h2 >>> ((i - 4) * 8)) & 0xff;
    chars.push(CODE_ALPHABET[mix % CODE_ALPHABET.length]);
  }
  return chars.join('');
}

/**
 * Formats an 8-character friend code as XXXX-XXXX for display.
 */
export function formatFriendCode(code: string): string {
  const clean = normalizeSocialCode(code);
  if (clean.length === 8) {
    return `${clean.slice(0, 4)}-${clean.slice(4)}`;
  }
  return clean;
}

/**
 * Normalizes user-entered friend or room codes (strips spaces/hyphens, uppercases).
 */
export function normalizeSocialCode(raw: string): string {
  return raw.toUpperCase().replace(/[\s\-_]/g, '').slice(0, 12);
}

/**
 * Deterministic canonical document ID for a friendship pair between two UIDs.
 */
export function getFriendPairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}__${uidB}` : `${uidB}__${uidA}`;
}

/**
 * Generates a cryptographically strong 6-character collaborative room code.
 */
export function generateRoomId(length = 6): string {
  const targetLen = Math.max(6, Math.min(12, Math.floor(length)));
  const bytes = new Uint8Array(targetLen);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < targetLen; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let out = '';
  for (let i = 0; i < targetLen; i++) {
    out += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return out;
}

export function sanitizeDisplayName(name: string | null | undefined): string {
  const cleaned = (name ?? '').trim().slice(0, MAX_DISPLAY_NAME_LENGTH);
  return cleaned.length > 0 ? cleaned : 'KodLingo Öğrencisi';
}

export function sanitizeCountryCode(code: string | null | undefined): string {
  const clean = (code ?? 'TR').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 4);
  return COUNTRY_CODE_PATTERN.test(clean) ? clean : 'TR';
}

export function sanitizeBio(bio: string | null | undefined): string {
  return (bio ?? '').trim().slice(0, MAX_BIO_LENGTH);
}

export function sanitizeRoomTitle(title: string): string {
  const cleaned = title.trim().slice(0, MAX_ROOM_TITLE_LENGTH);
  return cleaned.length > 0 ? cleaned : 'Ortak Oyun';
}

export function formatRelativeTimestamp(ms: number | null | undefined, nowMs: number = Date.now()): string {
  if (!ms || !Number.isFinite(ms)) return 'şimdi';
  const diffSec = Math.max(0, Math.floor((nowMs - ms) / 1000));
  if (diffSec < 10) return 'şimdi';
  if (diffSec < 60) return `${diffSec} sn önce`;
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} dk önce`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr} sa önce`;
  const diffDay = Math.floor(diffHr / 24);
  return `${diffDay} gün önce`;
}
