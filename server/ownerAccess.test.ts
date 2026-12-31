import { test } from 'node:test';
import assert from 'node:assert/strict';
import { verifyAccessCode, issueOwnerCookie, hasOwnerAccess, clearOwnerCookie } from './ownerAccess.js';

test('owner access grants only a signed, expiring cookie for the matching server secret', () => {
  const secret = 'test-only-secret-long-enough-0000';
  const now = Date.now();
  assert.equal(verifyAccessCode('wrong', secret),false);
  assert.equal(verifyAccessCode(secret,secret),true);
  const setCookie = issueOwnerCookie(secret,now);
  assert.match(setCookie,/HttpOnly; Secure; SameSite=Strict/);
  assert.equal(setCookie.includes(secret),false);
  const cookie = setCookie.split(';')[0];
  assert.equal(hasOwnerAccess({headers:{cookie}},secret,now),true);
  assert.equal(hasOwnerAccess({headers:{cookie}},secret+'changed',now),false);
  assert.equal(hasOwnerAccess({headers:{cookie}},secret,now+31*86400000),false);
  assert.equal(hasOwnerAccess({headers:{cookie:cookie.slice(0,-2)+'xx'}},secret,now),false);
  assert.equal(hasOwnerAccess({headers:{}},secret,now),false);
  assert.match(clearOwnerCookie(),/Max-Age=0/);
});
