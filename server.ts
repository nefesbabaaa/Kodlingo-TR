import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const ROOT_DIR = path.resolve(process.cwd());
const DIST_DIR = path.join(ROOT_DIR, 'dist');
const FIREBASE_CONFIG_PATH = path.join(ROOT_DIR, 'firebase-applet-config.json');

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 5 * 60 * 1000;
const MAX_FAILED_ATTEMPTS = 6;
const MIN_PASSCODE_LENGTH = 6;
const MAX_PASSCODE_LENGTH = 128;

// Keep session signing secret strictly in memory if env var is unset
const SESSION_SECRET =
  process.env.DEVELOPER_SESSION_SECRET?.trim() || crypto.randomBytes(32).toString('hex');

interface FirebaseAppletConfig {
  projectId?: string;
}

let firebaseProjectId = '';
try {
  if (fs.existsSync(FIREBASE_CONFIG_PATH)) {
    const raw = fs.readFileSync(FIREBASE_CONFIG_PATH, 'utf8');
    const parsed = JSON.parse(raw) as FirebaseAppletConfig;
    if (typeof parsed.projectId === 'string' && parsed.projectId.trim().length > 0) {
      firebaseProjectId = parsed.projectId.trim();
    }
  }
} catch {
  firebaseProjectId = '';
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : undefined);
const adminAuth = getAuth(adminApp);

interface ClaimedPasscodeRecord {
  salt: string;
  hashHex: string;
  claimedByUid: string;
  claimedAt: number;
}

// First-run fallback hash held strictly on server memory when DEVELOPER_PASSCODE is unset
let claimedPasscode: ClaimedPasscodeRecord | null = null;
const revokedJtis = new Set<string>();

interface AttemptBucket {
  count: number;
  resetAt: number;
}
const failedAttempts = new Map<string, AttemptBucket>();

function getEnvPasscode(): string {
  return (process.env.DEVELOPER_PASSCODE ?? '').trim();
}

function getAuthMode(): 'env' | 'claimed' | 'unconfigured' {
  if (getEnvPasscode().length > 0) return 'env';
  if (claimedPasscode !== null) return 'claimed';
  return 'unconfigured';
}

function getClientKey(req: Request, uid: string): string {
  const forwarded = req.headers['x-forwarded-for'];
  const ip =
    typeof forwarded === 'string'
      ? forwarded.split(',')[0].trim()
      : req.socket.remoteAddress || 'unknown';
  return `${ip}:${uid}`;
}

function isRateLimited(key: string): { limited: boolean; retryAfterSec: number } {
  const now = Date.now();
  const bucket = failedAttempts.get(key);
  if (!bucket) return { limited: false, retryAfterSec: 0 };
  if (now >= bucket.resetAt) {
    failedAttempts.delete(key);
    return { limited: false, retryAfterSec: 0 };
  }
  if (bucket.count >= MAX_FAILED_ATTEMPTS) {
    return { limited: true, retryAfterSec: Math.ceil((bucket.resetAt - now) / 1000) };
  }
  return { limited: false, retryAfterSec: 0 };
}

function recordFailure(key: string): void {
  const now = Date.now();
  const bucket = failedAttempts.get(key);
  if (!bucket || now >= bucket.resetAt) {
    failedAttempts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
  } else {
    bucket.count += 1;
  }
}

function clearFailures(key: string): void {
  failedAttempts.delete(key);
}

function safeEqualStrings(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a, 'utf8').digest();
  const hashB = crypto.createHash('sha256').update(b, 'utf8').digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function hashPasscodeScrypt(passcode: string, saltHex?: string): Promise<{ salt: string; hashHex: string }> {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  return new Promise((resolve, reject) => {
    crypto.scrypt(passcode, salt, 64, (err, derivedKey) => {
      if (err) {
        reject(err);
        return;
      }
      resolve({ salt, hashHex: derivedKey.toString('hex') });
    });
  });
}

async function verifyPasscode(candidate: string): Promise<boolean> {
  const envSecret = getEnvPasscode();
  if (envSecret.length > 0) {
    return safeEqualStrings(candidate, envSecret);
  }
  if (claimedPasscode !== null) {
    const { hashHex } = await hashPasscodeScrypt(candidate, claimedPasscode.salt);
    const a = Buffer.from(hashHex, 'hex');
    const b = Buffer.from(claimedPasscode.hashHex, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  return false;
}

interface DevSessionPayload {
  uid: string;
  jti: string;
  iat: number;
  exp: number;
}

function signDevToken(uid: string): { token: string; expiresAt: number } {
  const now = Date.now();
  const exp = now + SESSION_TTL_MS;
  const payload: DevSessionPayload = {
    uid,
    jti: crypto.randomBytes(16).toString('hex'),
    iat: now,
    exp,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return { token: `${encoded}.${sig}`, expiresAt: exp };
}

function verifyDevToken(rawToken: string | undefined): DevSessionPayload | null {
  if (!rawToken || typeof rawToken !== 'string') return null;
  const parts = rawToken.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  const bufA = Buffer.from(sig, 'utf8');
  const bufB = Buffer.from(expectedSig, 'utf8');
  if (bufA.length !== bufB.length || !crypto.timingSafeEqual(bufA, bufB)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as Partial<DevSessionPayload>;
    if (
      typeof decoded.uid !== 'string' ||
      typeof decoded.jti !== 'string' ||
      typeof decoded.iat !== 'number' ||
      typeof decoded.exp !== 'number'
    ) {
      return null;
    }
    if (revokedJtis.has(decoded.jti)) return null;
    if (Date.now() >= decoded.exp) return null;
    return decoded as DevSessionPayload;
  } catch {
    return null;
  }
}

async function verifyFirebaseBearer(req: Request): Promise<{ uid: string; emailVerified: boolean } | null> {
  const authHeader = req.headers.authorization;
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    if (!decoded.uid) return null;
    return {
      uid: decoded.uid,
      emailVerified: decoded.email_verified === true,
    };
  } catch {
    return null;
  }
}

function getHeaderDevToken(req: Request): string | undefined {
  const header = req.headers['x-dev-token'];
  return typeof header === 'string' ? header.trim() : undefined;
}

async function startServer(): Promise<void> {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  // Basic hardening headers without blocking iframe preview
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/dev/status', async (req: Request, res: Response) => {
    const mode = getAuthMode();
    const user = await verifyFirebaseBearer(req);
    const devSession = verifyDevToken(getHeaderDevToken(req));
    const isDeveloper = Boolean(user && devSession && devSession.uid === user.uid);

    res.json({
      configured: mode !== 'unconfigured',
      mode,
      isDeveloper,
      expiresAt: isDeveloper ? devSession?.exp ?? null : null,
    });
  });

  app.post('/api/dev/setup', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearer(req);
    if (!user || !user.emailVerified) {
      res.status(401).json({ error: 'Önce doğrulanmış Google hesabınla giriş yap.' });
      return;
    }

    if (getAuthMode() !== 'unconfigured') {
      res.status(409).json({ error: 'Yönetici şifresi zaten tanımlı. Giriş sekmesini kullan.' });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (passcode.length < MIN_PASSCODE_LENGTH || passcode.length > MAX_PASSCODE_LENGTH) {
      res.status(400).json({ error: `Şifre en az ${MIN_PASSCODE_LENGTH} karakter olmalı.` });
      return;
    }

    // Double-check atomically before assigning
    if (getAuthMode() !== 'unconfigured') {
      res.status(409).json({ error: 'Yönetici şifresi zaten tanımlandı.' });
      return;
    }

    const hashed = await hashPasscodeScrypt(passcode);
    claimedPasscode = {
      salt: hashed.salt,
      hashHex: hashed.hashHex,
      claimedByUid: user.uid,
      claimedAt: Date.now(),
    };

    const { token, expiresAt } = signDevToken(user.uid);
    res.status(201).json({
      isDeveloper: true,
      mode: 'claimed',
      token,
      expiresAt,
    });
  });

  app.post('/api/dev/unlock', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearer(req);
    if (!user || !user.emailVerified) {
      res.status(401).json({ error: 'Önce doğrulanmış Google hesabınla giriş yap.' });
      return;
    }

    const mode = getAuthMode();
    if (mode === 'unconfigured') {
      res.status(409).json({
        error: 'Sunucuda henüz yönetici şifresi ayarlanmadı.',
        mode,
      });
      return;
    }

    const rateKey = getClientKey(req, user.uid);
    const rateCheck = isRateLimited(rateKey);
    if (rateCheck.limited) {
      res.status(429).json({
        error: `Çok fazla hatalı deneme. ${rateCheck.retryAfterSec} saniye sonra tekrar dene.`,
      });
      return;
    }

    const passcode = typeof req.body?.passcode === 'string' ? req.body.passcode.trim() : '';
    if (!passcode || passcode.length > MAX_PASSCODE_LENGTH) {
      recordFailure(rateKey);
      res.status(400).json({ error: 'Geçerli bir şifre gir.' });
      return;
    }

    const ok = await verifyPasscode(passcode);
    if (!ok) {
      recordFailure(rateKey);
      res.status(403).json({ error: 'Yönetici şifresi hatalı.' });
      return;
    }

    clearFailures(rateKey);
    const { token, expiresAt } = signDevToken(user.uid);
    res.json({
      isDeveloper: true,
      mode,
      token,
      expiresAt,
    });
  });

  app.post('/api/dev/verify', async (req: Request, res: Response) => {
    const user = await verifyFirebaseBearer(req);
    const devSession = verifyDevToken(getHeaderDevToken(req));
    if (!user || !devSession || devSession.uid !== user.uid) {
      res.status(401).json({ isDeveloper: false });
      return;
    }
    res.json({ isDeveloper: true, expiresAt: devSession.exp });
  });

  app.post('/api/dev/lock', (req: Request, res: Response) => {
    const devSession = verifyDevToken(getHeaderDevToken(req));
    if (devSession) {
      revokedJtis.add(devSession.jti);
    }
    res.json({ isDeveloper: false });
  });

  // Unknown API routes return clean JSON 404
  app.use('/api', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'Endpoint bulunamadı.' });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(DIST_DIR)) {
    app.use(
      express.static(DIST_DIR, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );
    app.get('*', (_req: Request, res: Response) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`KodLingo server listening on http://localhost:${port}`);
  });
}

void startServer();
