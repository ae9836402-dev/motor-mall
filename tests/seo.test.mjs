import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestGet as part } from '../functions/part/[id].js';
import { toSentry } from '../public/core/sentry.js';
import { nextStage, stageOf } from '../public/modules/orders/logic.js';

const html = '<html><head><title>x</title></head><body><div id="seo">y</div></body></html>';
test('صفحة القطعة: عنوان وبيانات منظمة ومحتوى آمن', async () => {
  const saved = { builtAt: Date.now(), hours: 6, parts: [{ id: 'p1', title: '<b>تيل</b>', price: 100, stock: 1, active: true, category: 'brakes', condition: 'new' }] };
  const env = { KYC: { get: async () => ({ text: async () => JSON.stringify(saved) }) }, ASSETS: { fetch: async () => new Response(html) } };
  const res = await part({ env, params: { id: 'p1' }, request: new Request('https://x.dev/part/p1') });
  const page = await res.text();
  assert.equal(res.status, 200);
  assert.match(page, /application\/ld\+json/);
  assert.match(page, /rel="canonical" href="https:\/\/x.dev\/part\/p1"/);
  assert.match(page, /InStock/);
  assert.ok(!page.includes('<b>تيل'));
});
test('مراحل الطلب وSentry', async () => {
  assert.equal(nextStage({ status: 'accepted' }), 'preparing');
  assert.equal(nextStage({ status: 'accepted', stage: 'preparing' }), 'packed');
  assert.equal(stageOf({ status: 'delivered', stage: 'packed' }), 'delivered');
  assert.equal(nextStage({ status: 'completed' }), null);
  assert.equal(toSentry(new Error('x'), ''), null);
});
