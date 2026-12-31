import type { IncomingMessage, ServerResponse } from 'node:http';
import { allowBibliographicRequest, readSmallJson } from '../../server/vercelApiGuard.js';
import { verifyAccessCode, ownerAccessConfigured, issueOwnerCookie, clearOwnerCookie } from '../../server/ownerAccess.js';

export default async function handler(req: IncomingMessage & {body?:unknown}, res: ServerResponse) {
  const send = (status: number, body: unknown) => {
    res.statusCode = status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control','no-store');
    res.end(JSON.stringify(body));
  };
  if (req.method !== 'POST') return send(405,{error:'Método não permitido.'});
  if (!allowBibliographicRequest(req,res)) return send(429,{error:'Muitas tentativas. Aguarde um minuto.'});
  // Same-origin JSON only. Foreign sites must not establish or clear a session.
  const origin = req.headers.origin;
  if (typeof origin === 'string' && origin !== 'https://'+req.headers.host)
    return send(403,{error:'Origem não autorizada.'});
  let body: unknown;
  try { body = await readSmallJson(req); } catch { return send(400,{error:'Solicitação inválida.'}); }
  const input = (body && typeof body === 'object') ? body as Record<string,unknown> : {};
  if (input.logout === true) {
    res.setHeader('Set-Cookie',clearOwnerCookie());
    return send(200,{ok:true,ownerAuthorized:false});
  }
  if (!ownerAccessConfigured()) return send(503,{error:'Acesso privado ainda não configurado.'});
  if (!verifyAccessCode(input.code)) return send(401,{error:'Código de acesso incorreto.'});
  res.setHeader('Set-Cookie',issueOwnerCookie());
  return send(200,{ok:true,ownerAuthorized:true});
}
