import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import type { IncomingMessage } from 'node:http';

const COOKIE = 'acervo_owner';
const LIFETIME_SECONDS = 30 * 24 * 60 * 60;

// No default credential. The code must be random, not a short PIN.
function ownerSecret(env = process.env): string | undefined {
  const value = env.ACERVO_OWNER_ACCESS_CODE;
  return value && value.length >= 24 && value.length <= 256 ? value : undefined;
}

export const ownerAccessRequired = () => process.env.VERCEL_ENV === 'production';
export const ownerAccessConfigured = () => Boolean(ownerSecret());
const digest = (value: string) => createHash('sha256').update(value).digest();
export function verifyAccessCode(code: unknown, secret = ownerSecret()): boolean {
  return Boolean(secret && typeof code === 'string' && code.length <= 256 &&
    timingSafeEqual(digest(code), digest(secret)));
}
function signature(payload: string, secret: string) {
  return createHmac('sha256', secret).update('acervo-owner-v1:' + payload).digest('base64url');
}
export function issueOwnerCookie(secret = ownerSecret(), now = Date.now()): string {
  if (!secret) throw new Error('Owner access is not configured');
  const payload = Math.floor(now / 1000 + LIFETIME_SECONDS) + '.' + randomBytes(18).toString('base64url');
  return COOKIE + '=' + payload + '.' + signature(payload, secret) +
    '; Path=/api/bibliographic; HttpOnly; Secure; SameSite=Strict; Max-Age=' + LIFETIME_SECONDS;
}
export function clearOwnerCookie() {
  return COOKIE + '=; Path=/api/bibliographic; HttpOnly; Secure; SameSite=Strict; Max-Age=0';
}
export function hasOwnerAccess(req: Pick<IncomingMessage,'headers'>, secret = ownerSecret(), now = Date.now()): boolean {
  if (!secret || typeof req.headers.cookie !== 'string' || req.headers.cookie.length > 8192) return false;
  const cookies = req.headers.cookie.split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));
  if (cookies.length !== 1) return false;
  const match = cookies[0].slice(COOKIE.length+1).match(/^(\d{10})\.([\w-]{24})\.([\w-]{43})$/);
  if (!match || Number(match[1]) <= Math.floor(now/1000) || Number(match[1]) > Math.floor(now/1000) + LIFETIME_SECONDS) return false;
  return timingSafeEqual(digest(match[3]), digest(signature(match[1]+'.'+match[2], secret)));
}
