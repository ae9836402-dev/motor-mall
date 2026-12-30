import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/proof.js';

test('صور المستخدمين: غير صاحبها ممنوع', async () => {
  const real = globalThis.fetch;
  let me = 'stranger', seller = false;
  globalThis.fetch = async (url) => {
    const u = String(url);
    if (u.includes('identitytoolkit')) return Response.json({ users: [{ localId: me }] });
    if (u.includes('/kyc/') && seller) return Response.json({ fields: { status: { stringValue: 'approved' } } });
    return new Response(null, { status: 403 });
  };
  const env = { FIREBASE_PROJECT_ID: 'p', KYC: { get: async () => ({ body: 'x', httpMetadata: { contentType: 'image/png' } }) } };
  const see = async (key) => (await onRequest({ env, request: new Request(`https://x/api/proof?key=${key}`, { headers: { Authorization: 'Bearer t' } }) })).status;
  const id = '00000000-0000-0000-0000-000000000000';
  try {
    for (const key of [`proofs/owner/${id}`, `requests/owner/${id}`, `chat/order1/${id}`]) assert.equal(await see(key), 403, key);
    assert.equal(await see('catalog/parts.json'), 400);
    assert.equal(await see(`kyc/owner/front`), 400);
    seller = true;
    assert.equal(await see(`requests/owner/${id}`), 200);
    me = 'owner'; seller = false;
    assert.equal(await see(`proofs/owner/${id}`), 200);
  } finally { globalThis.fetch = real; }
});
