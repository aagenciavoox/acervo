import type { IncomingMessage, ServerResponse } from 'node:http';

const WINDOW_MS = 60_000;
const MAX_KEYS = 1024;
const counters = new Map<string, { count: number; until: number }>();
let globalCounter = { count: 0, until: 0 };

export function headerValue(req: IncomingMessage, name: string): string {
  const value = req.headers?.[name];
  return Array.isArray(value) ? value[0] ?? '' : value ?? '';
}

/** Soft rate cap per warm function instance, not a distributed firewall. */
export function allowBibliographicRequest(req: IncomingMessage, res: ServerResponse): boolean {
  const now = Date.now();
  if (globalCounter.until <= now) globalCounter = { count: 0, until: now + WINDOW_MS };
  if (globalCounter.count >= 120) {
    res.setHeader('Retry-After', '60');
    return false;
  }
  const ip = (
    headerValue(req, 'x-vercel-forwarded-for').split(',')[0] ||
    req.socket?.remoteAddress || 'unknown'
  ).trim().slice(0, 80);
  let item = counters.get(ip);
  if (!item || item.until <= now) {
    if (counters.size >= MAX_KEYS && !item) {
      for (const [key, counter] of counters) if (counter.until <= now) counters.delete(key);
      if (counters.size >= MAX_KEYS) {
        res.setHeader('Retry-After', '60');
        return false;
      }
    }
    item = { count: 0, until: now + WINDOW_MS };
    counters.set(ip, item);
  }
  if (item.count >= 45) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil((item.until - now) / 1000))));
    return false;
  }
  item.count++;
  globalCounter.count++;
  return true;
}

export function parsePreferenceHeader(req: IncomingMessage): unknown {
  const raw = headerValue(req, 'x-acervo-preferences');
  if (!raw || raw.length > 2048) return undefined;
  try { return JSON.parse(raw); } catch { return undefined; }
}

/** Limit incoming JSON even when Vercel has already parsed the body. */
export async function readSmallJson(req: IncomingMessage & { body?: unknown }): Promise<unknown> {
  const max = 16 * 1024;
  const raw = req.body;
  if (raw !== undefined) {
    const text = typeof raw === 'string' ? raw : JSON.stringify(raw ?? {});
    if (Buffer.byteLength(text) > max) throw new Error('Payload too large');
    return JSON.parse(text);
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const b = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += b.length;
    if (size > max) throw new Error('Payload too large');
    chunks.push(b);
  }
  return size ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {};
}
