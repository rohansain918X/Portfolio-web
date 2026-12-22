import crypto from 'node:crypto';
import { getAdminConfig } from '@/lib/env';

export const ADMIN_COOKIE_NAME = 'rs_admin_session';
const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

/** Constant-time string comparison that handles unequal lengths safely. */
export function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) {
    // Compare dummy equal-length buffers so timing does not leak length directly.
    crypto.timingSafeEqual(bufA, bufA);
    return false;
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

/** SHA-256 hex digest for hashing visitor session tokens and IPs before storage. */
export function sha256Hex(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

/** Create a signed HMAC-SHA256 admin session token valid for 12 hours. */
export function createAdminSessionToken(): string | null {
  const cfg = getAdminConfig();
  if (!cfg) return null;

  const payload = Buffer.from(
    JSON.stringify({
      sub: 'admin',
      exp: Date.now() + SESSION_TTL_MS,
      nonce: crypto.randomBytes(8).toString('hex'),
    }),
    'utf8'
  ).toString('base64url');

  const sig = crypto
    .createHmac('sha256', cfg.sessionSecret)
    .update(payload)
    .digest('base64url');

  return `${payload}.${sig}`;
}

/** Verify the HMAC-SHA256 admin cookie value. */
export function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const cfg = getAdminConfig();
  if (!cfg) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [payload, sig] = parts;
  if (!payload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', cfg.sessionSecret)
    .update(payload)
    .digest('base64url');

  if (!safeEqual(sig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, 'base64url').toString('utf8')
    ) as { sub?: string; exp?: number };

    return parsed.sub === 'admin' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

/** Generate a short human-readable session code (e.g. "R4K9T2") for Telegram labels. */
export function generateShortCode(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

/** Generate a 256-bit visitor capability token for reading/continuing one chat session. */
export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString('base64url');
}

/** Generate an unguessable per-session Supabase Realtime Broadcast channel name. */
export function generateRealtimeChannel(sessionId: string): string {
  return `chat:${sessionId}:${crypto.randomBytes(16).toString('hex')}`;
}
