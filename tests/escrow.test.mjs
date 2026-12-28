import test from 'node:test';
import assert from 'node:assert/strict';
import { createHmac } from 'node:crypto';
import { onRequestPost as webhook } from '../functions/api/fawaterak-webhook.js';
import { onRequestPost as escrow } from '../functions/api/escrow.js';
import { fields, decode } from '../functions/_shared/db.js';

test('الضمان: توقيع، حجز، تحرير بالعمولة مرة واحدة، وسحب', async () => {
  const pair = await crypto.subtle.generateKey({ name: 'RSASSA-PKCS1-v1_5', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['sign']);
  const pem = `-----BEGIN PRIVATE KEY-----\n${Buffer.from(await crypto.subtle.exportKey('pkcs8', pair.privateKey)).toString('base64')}\n-----END PRIVATE KEY-----`;
  const env = { FIREBASE_PROJECT_ID: 'p', FAWATERAK_API_KEY: 'k', FIREBASE_SERVICE_ACCOUNT: JSON.stringify({ client_email: 'a@b', private_key: pem }) };
  const docs = new Map([
    ['payments/inv123', { buyerId: 'buyer', orders: 'o1', amount: 11000, done: false }],
    ['orders/o1', { buyerId: 'buyer', sellerId: 'seller', title: 't', total: 100, returnDays: 0, shippingFee: 10, commission: 500, payment: 'online', status: 'awaiting_payment' }],
  ]);
  const real = globalThis.fetch;
  globalThis.fetch = async (url, options) => {
    const u = String(url);
    if (u.includes('identitytoolkit')) return Response.json({ users: [{ localId: 'buyer' }] });
    if (u.includes('oauth2')) return Response.json({ access_token: 'x' });
    const path = (s) => s.split('/documents/')[1];
    if (u.endsWith(':commit')) {
      for (const w of JSON.parse(options.body).writes) {
        const key = path(w.update.name);
        const data = Object.fromEntries(Object.entries(w.update.fields).map(([k, v]) => [k, decode(v)]));
        docs.set(key, { ...docs.get(key), ...data });
      }
      return Response.json({});
    }
    const found = docs.get(path(u));
    return found ? Response.json({ fields: fields(found), updateTime: 't' }) : new Response(null, { status: 404 });
  };
  const hook = (hashKey) => webhook({ env, request: new Request('https://x', { method: 'POST', body: JSON.stringify({ invoice_id: 1, invoice_key: 'inv123', payment_method: 'card', hashKey }) }) });
  const call = (body) => escrow({ env, request: new Request('https://x', { method: 'POST', headers: { Authorization: 'Bearer t' }, body: JSON.stringify(body) }) });
  const good = createHmac('sha256', 'k').update('InvoiceId=1&InvoiceKey=inv123&PaymentMethod=card').digest('hex');
  try {
    assert.equal((await hook('00')).status, 400);
    assert.equal((await hook(good)).status, 200);
    assert.equal(docs.get('orders/o1').status, 'pending');
    assert.equal(docs.get('escrow/o1').amount, 11000);
    assert.equal((await call({ action: 'release', id: 'o1' })).status, 409);
    docs.get('orders/o1').status = 'delivered';
    assert.equal((await call({ action: 'release', id: 'o1' })).status, 200);
    assert.equal(docs.get('wallets/seller').balance, 10500);
    assert.equal((await call({ action: 'release', id: 'o1' })).status, 409);
    assert.equal((await call({ action: 'withdraw', amount: 5, method: 'bank', account: '1' })).status, 409);
    // بمدة مرتجع: الفلوس معلقة، والمرتجع لعيب يرجعها كاملة للعميل.
    docs.set('orders/o2', { buyerId: 'buyer', sellerId: 's2', total: 100, returnDays: 14, payment: 'online', status: 'delivered' });
    docs.set('escrow/o2', { buyerId: 'buyer', sellerId: 's2', amount: 10000, commission: 500, shipping: 0, status: 'held' });
    assert.equal((await call({ action: 'release', id: 'o2' })).status, 200);
    assert.equal(docs.get('escrow/o2').status, 'waiting');
    assert.equal(docs.has('wallets/s2'), false);
    docs.set('returns/o2', { status: 'approved', type: 'damaged' });
    docs.set('admins/buyer', { ok: true });
    assert.equal((await call({ action: 'returnDone', id: 'o2' })).status, 200);
    assert.equal(docs.get('wallets/buyer').balance, 10000);
  } finally { globalThis.fetch = real; }
});
