import test from 'node:test';
import assert from 'node:assert/strict';
import { connect } from '../functions/_shared/db.js';

test('السيرفر يقرا أكتر من 300 سجل على دفعات', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']);
  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64')}\n-----END PRIVATE KEY-----`;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    if (String(url).includes('oauth2')) return Response.json({ access_token: 'x' });
    const from = JSON.parse(options.body).structuredQuery.startAt ? 300 : 0;
    return Response.json(Array.from({ length: from ? 50 : 300 }, (_, i) => ({ document: { name: `d/${from + i}`, fields: {} } })));
  };
  try {
    const db = await connect({ FIREBASE_PROJECT_ID: 'p', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b', private_key: pem }) });
    assert.equal((await db.find('kyc', 'status', 'approved')).length, 350);
  } finally { globalThis.fetch = real; }
});
