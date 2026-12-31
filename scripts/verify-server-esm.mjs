// Test the actual Node ESM module graph without a TypeScript loader or bundler.
// A build that only uses Vite/tsx can hide missing import extensions in Vercel functions.
import assert from 'node:assert/strict';
import { mkdtemp, readdir, mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { pathToFileURL } from 'node:url';
import { transform } from 'esbuild';

const root = await mkdtemp(join(process.cwd(), '.vercel-esm-test-'));
async function compile(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = join(dir, entry.name);
    if (entry.isDirectory()) await compile(file);
    else if (entry.name.endsWith('.ts') && !entry.name.endsWith('.test.ts')) {
      const target = join(root, file.replace(/\.ts$/, '.js'));
      await mkdir(dirname(target), { recursive: true });
      const out = await transform(await readFile(file, 'utf8'), { loader: 'ts', format: 'esm', target: 'es2022' });
      await writeFile(target, out.code);
    }
  }
}

async function call(handler, req) {
  let body;
  const res = { statusCode: 200, setHeader() {}, end(text) { body = JSON.parse(text); } };
  await handler({ headers: {}, socket: {}, ...req }, res);
  return { status: res.statusCode, body };
}

try {
  await Promise.all(['api', 'server', 'src/lib/bibliographic'].map(compile));
  const path = (name) => pathToFileURL(join(root, 'api/bibliographic', name)).href;
  const [providers, lookup, config, cover, access] = await Promise.all(
    ['providers.js', 'lookup/[isbn].js', 'providers/config.js', 'validate-cover.js', 'access.js'].map(name => import(path(name)))
  );
  const status = await call(providers.default, {method:'GET'});
  assert.equal(status.status, 200);
  assert.equal(status.body.serverProxyActive, true);
  assert.equal(status.body.providers.length, 6);
  const result = await call(lookup.default, {method:'GET', query:{isbn:'7891234567890'}});
  assert.equal(result.status, 400);
  const prefs = await call(config.default, {method:'POST',body:{}});
  assert.equal(prefs.status, 200);
  const invalidCover = await call(cover.default, {method:'POST',body:{url:''}});
  assert.equal(invalidCover.status, 400);
  const denied = await call(access.default, {method:'GET'});
  assert.equal(denied.status,405);
  console.log('All 5 Vercel endpoints loaded and passed under native Node ESM.');
} finally {
  await rm(root, {recursive:true, force:true});
}
