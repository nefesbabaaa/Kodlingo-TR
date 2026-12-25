import type { User } from 'firebase/auth';

export type DevAuthMode = 'env' | 'claimed' | 'unconfigured';

export interface DevStatusResponse {
  configured: boolean;
  mode: DevAuthMode;
  isDeveloper: boolean;
  expiresAt: number | null;
}

export interface DevUnlockResponse {
  isDeveloper: boolean;
  mode: DevAuthMode;
  token: string;
  expiresAt: number;
}

// Held strictly in JS module memory (never written to localStorage or sessionStorage)
let inMemoryDevToken: string | null = null;
let inMemoryDevUid: string | null = null;

export function clearDevSessionMemory(): void {
  inMemoryDevToken = null;
  inMemoryDevUid = null;
}

export function getInMemoryDevToken(uid: string | null | undefined): string | null {
  if (!uid || !inMemoryDevToken || inMemoryDevUid !== uid) {
    return null;
  }
  return inMemoryDevToken;
}

async function buildAuthHeaders(user: User | null): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (user) {
    const idToken = await user.getIdToken();
    headers.Authorization = `Bearer ${idToken}`;
    const devToken = getInMemoryDevToken(user.uid);
    if (devToken) {
      headers['X-Dev-Token'] = devToken;
    }
  }
  return headers;
}

export async function fetchDevStatus(user: User | null): Promise<DevStatusResponse> {
  const headers = await buildAuthHeaders(user);
  const res = await fetch('/api/dev/status', {
    method: 'GET',
    headers,
    cache: 'no-store',
  });
  if (!res.ok) {
    throw new Error('Geliştirici durumu alınamadı.');
  }
  const data = (await res.json()) as DevStatusResponse;
  if (!data.isDeveloper) {
    clearDevSessionMemory();
  }
  return data;
}

export async function setupDevPasscode(user: User, passcode: string): Promise<DevUnlockResponse> {
  const headers = await buildAuthHeaders(user);
  const res = await fetch('/api/dev/setup', {
    method: 'POST',
    headers,
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<DevUnlockResponse> & { error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Yönetici şifresi ayarlanamadı.');
  }
  inMemoryDevToken = data.token;
  inMemoryDevUid = user.uid;
  return data as DevUnlockResponse;
}

export async function unlockDevMode(user: User, passcode: string): Promise<DevUnlockResponse> {
  const headers = await buildAuthHeaders(user);
  const res = await fetch('/api/dev/unlock', {
    method: 'POST',
    headers,
    body: JSON.stringify({ passcode }),
  });
  const data = (await res.json().catch(() => ({}))) as Partial<DevUnlockResponse> & { error?: string };
  if (!res.ok || !data.token) {
    throw new Error(data.error || 'Yönetici şifresi hatalı.');
  }
  inMemoryDevToken = data.token;
  inMemoryDevUid = user.uid;
  return data as DevUnlockResponse;
}

export async function lockDevMode(user: User | null): Promise<void> {
  try {
    const devToken = getInMemoryDevToken(user?.uid);
    if (devToken) {
      await fetch('/api/dev/lock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Dev-Token': devToken,
        },
      });
    }
  } finally {
    clearDevSessionMemory();
  }
}
