import { test } from 'node:test';
import assert from 'node:assert/strict';
import { allowServerCoverUrl, credentialsAllowed, sanitizePreferences } from './bibliographicPolicy';
import { handleGetProviders, handlePostProvidersConfig, handleValidateCover } from './bibliographicServer';
import { validateCoverCandidate } from '../src/lib/bibliographic/coverValidation';
import type { CoverCandidate } from '../src/lib/bibliographic/types';
import { allowBibliographicRequest, readSmallJson } from './vercelApiGuard';
import type { IncomingMessage, ServerResponse } from 'node:http';

test('Vercel public mode never enables server credentials without verified owner access', () => {
  assert.equal(credentialsAllowed({ VERCEL: '1' }), false);
  assert.equal(credentialsAllowed({ VERCEL_ENV: 'preview', BIBLIOGRAPHIC_PROTECTED_DEPLOYMENT: 'false' }), false);
  assert.equal(credentialsAllowed({ VERCEL_ENV: 'production', BIBLIOGRAPHIC_PROTECTED_DEPLOYMENT: 'true' }), false);
  assert.equal(credentialsAllowed({ VERCEL_ENV: 'production' }, true), true);
  assert.equal(credentialsAllowed({}), true);
});
test('provider preferences are sanitized and do not mutate the global configuration', () => {
  const initial = handleGetProviders().body.runtimeConfig;
  const result = handlePostProvidersConfig({ enabledByProvider: { google_books: false, bookinfo: true, evil: true }, priorityOrderBr: ['unknown','google_books','google_books'] });
  assert.equal(result.body.runtimeConfig.enabledByProvider.google_books, false);
  assert.equal(result.body.runtimeConfig.priorityOrderBr[0], 'google_books');
  assert.equal(Object.hasOwn(result.body.runtimeConfig.enabledByProvider, 'evil'), false);
  assert.deepEqual(handleGetProviders().body.runtimeConfig, initial);
  assert.doesNotThrow(() => sanitizePreferences({ priorityOrderBr: 7, priorityOrderIntl: {}, enabledByProvider: 'bad' }));
});
test('server only validates approved HTTPS cover domains and never follows an unapproved redirect', async () => {
  assert.equal(allowServerCoverUrl('https://covers.openlibrary.org/b/isbn/123-L.jpg'), true);
  assert.equal(allowServerCoverUrl('https://127.0.0.1/secret'), false);
  assert.equal(allowServerCoverUrl('https://covers.openlibrary.org.evil.example/'), false);
  assert.equal(allowServerCoverUrl('https://covers.openlibrary.org:444/'), false);
  const base: CoverCandidate = {url:'https://covers.openlibrary.org/b/isbn/123-L.jpg',source:'open_library',sourceLabel:'OL',isExactEditionMatch:true,isEbook:false,isForeignMismatch:false,isBoxMismatch:false,validated:false};
  let calls = 0;
  const result = await validateCoverCandidate(base, { allowNetworkUrl: allowServerCoverUrl, fetchImpl: async (_u, opts) => {
    calls++; assert.equal(opts?.redirect, 'manual');
    return new Response(null, {status:302,headers:{Location:'https://127.0.0.1/'}});
  }});
  assert.equal(calls,1); assert.equal(result.validationStatus,'unverified');
  const unknown = await handleValidateCover('https://unknown.example.com/private');
  assert.equal(unknown.status,200);
  assert.equal((unknown.body as CoverCandidate).validationStatus,'unverified');
});
test('Vercel request guard prevents excessive bursts and oversized request bodies', async () => {
  const req={headers:{'x-vercel-forwarded-for':'test-ip'},socket:{}} as unknown as IncomingMessage;
  const res={setHeader() {}} as unknown as ServerResponse;
  for (let i=0;i<45;i++) assert.equal(allowBibliographicRequest(req,res),true);
  assert.equal(allowBibliographicRequest(req,res),false);
  await assert.rejects(readSmallJson({body:{url:'x'.repeat(20_000)}} as IncomingMessage & {body:unknown}));
});

test('Open Library cover redirects to strictly scoped Internet Archive image paths', async () => {
  const start = 'https://covers.openlibrary.org/b/id/8172473-L.jpg?default=false';
  const archive = 'https://archive.org/download/l_covers_0008/l_covers_0008_17.zip/0008172473-L.jpg';
  const image = 'https://ia902809.us.archive.org/view_archive.php?archive=/18/items/l_covers_0008/l_covers_0008_17.zip&file=0008172473-L.jpg';
  assert.equal(allowServerCoverUrl(archive), true);
  assert.equal(allowServerCoverUrl(image), true);
  assert.equal(allowServerCoverUrl('https://archive.org/download/unrelated/a.zip/file.jpg'), false);
  assert.equal(allowServerCoverUrl(image + '&url=http://127.0.0.1'), false);
  assert.equal(allowServerCoverUrl(image.replace('us.archive.org','us.archive.org.evil.example')), false);
  const result = await validateCoverCandidate({
    url:start,source:'open_library',sourceLabel:'OL',isExactEditionMatch:true,isEbook:false,
    isForeignMismatch:false,isBoxMismatch:false,validated:false,
  }, { allowNetworkUrl:allowServerCoverUrl, fetchImpl:async (input) => {
    const u = String(input);
    if (u === start) return new Response(null,{status:302,headers:{location:archive}});
    if (u === archive) return new Response(null,{status:302,headers:{location:image}});
    assert.equal(u,image);
    return new Response(null,{status:200,headers:{'content-type':'image/jpeg','content-length':'24000'}});
  } });
  assert.equal(result.validationStatus,'valid');
});
