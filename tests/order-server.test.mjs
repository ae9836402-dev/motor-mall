import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/order.js';
import { fields } from '../functions/_shared/db.js';

test('الطلب على السيرفر: يخصم المخزون ويسجل العمولة، ويرفض الزيادة', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']);
  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64')}\n-----END PRIVATE KEY-----`;
  const env = { FIREBASE_PROJECT_ID: 'p', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b', private_key: pem }) };
  const part = { active: true, ownerId: 'seller', storeId: 'seller_1', title: 'تيل', price: 450, stock: 3 };
  let writes;
  const real = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const u = String(url);
    if (u.includes('identitytoolkit')) return Response.json({ users: [{ localId: 'buyer' }] });
    if (u.includes('oauth2')) return Response.json({ access_token: 'x' });
    if (u.endsWith(':commit')) { writes ??= JSON.parse(options.body).writes; return Response.json({}); }
    if (u.endsWith('/parts/p1')) return Response.json({ fields: fields(part), updateTime: 't1' });
    return new Response(null, { status: 404 });
  };
  const shipping = { name: 'أحمد علي', governorate: 'الدقهلية', city: 'المنصورة', address: 'شارع الجمهورية', phone: '01000000000' };
  const call = (qty) => onRequestPost({ request: new Request('https://x/api/order', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify({ lines: [{ id: 'p1', qty }], shipping }) }), env });
  try {
    assert.equal((await call(5)).status, 409);
    assert.equal((await call(2)).status, 201);
    assert.equal(writes[0].update.fields.stock.integerValue, '1');
    assert.equal(writes[1].update.fields.fee.integerValue, '4500');
    assert.equal(writes[2].update.fields.balance.integerValue, '4500');
  } finally { globalThis.fetch = real; }
});
