import { hasOwnerAccess, ownerAccessRequired } from '../../../server/ownerAccess.js';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { allowBibliographicRequest, parsePreferenceHeader, readSmallJson } from '../../../server/vercelApiGuard.js';
import { handleLookupIsbn } from '../../../server/bibliographicServer.js';

type VercelRequest = IncomingMessage & {
  method?: string;
  query?: Record<string, string | string[]>;
  body?: unknown;
};

type VercelResponse = ServerResponse & {
  status?: (code: number) => VercelResponse;
  json?: (data: unknown) => void;
};

function sendJson(res: VercelResponse, status: number, body: unknown) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  if (typeof res.status === 'function' && typeof res.json === 'function') {
    res.status(status);
    res.json(body);
    return;
  }
  res.statusCode = status;
  res.end(JSON.stringify(body));
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    sendJson(res, 405, { error: 'Método não permitido. Use GET.' });
    return;
  }
  if (ownerAccessRequired() && !hasOwnerAccess(req)) { sendJson(res, 401, {error:'Acesso ao Acervo necessário.'}); return; }
  if (!allowBibliographicRequest(req, res)) { sendJson(res, 429, { error: 'Limite temporário de consultas.' }); return; }

  const queryIsbn = req.query?.isbn;
  const isbn = Array.isArray(queryIsbn) ? queryIsbn[0] ?? '' : String(queryIsbn ?? '');
  const rawBypass = req.query?.bypassCache;
  const bypassVal = Array.isArray(rawBypass) ? rawBypass[0] : rawBypass;
  const bypassCache = bypassVal === '1' || bypassVal === 'true';

  const out = await handleLookupIsbn(isbn, bypassCache, parsePreferenceHeader(req), hasOwnerAccess(req));
  sendJson(res, out.status, out.body);
}
