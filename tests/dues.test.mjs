import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../functions/api/proof.js';
import { feeOf, isFree } from '../public/modules/dues/logic.js';
import { hasContact } from '../public/modules/orders/logic.js';

test('العمولة: نسبة وثابتة وحدود، وعرض مجاني', () => {
  assert.equal(feeOf(450, { commissionPercent: 5 }), 2250);
  assert.equal(feeOf(450, { commissionPercent: 5, commissionFixed: 10 }), 3250);
  assert.equal(feeOf(10, { commissionPercent: 5, commissionMin: 2 }), 200);
  assert.equal(feeOf(9000, { commissionPercent: 5, commissionMax: 100 }), 10000);
  assert.equal(isFree({ freeUntil: 20 }, 10), true);
});
test('صورة الإثبات مرفوضة بدون دخول', async () => {
  const res = await onRequest({ request: new Request('https://x/api/proof'), env: {} });
  assert.equal(res.status, 401);
});
test('منع أرقام التواصل', () => {
  assert.equal(hasContact('كلمني ٠١٠ ٠٠٠ ٠٠٠٠٠'), true);
  assert.equal(hasContact('السعر 450 والمقاس 12'), false);
});

test('الشرائح ونسبة التاجر ', () => {
  const s = { commissionPercent: 5, tier1From: 1000, tier1Percent: 4 };
  assert.equal(feeOf(1000, s), 4000);
  assert.equal(feeOf(1000, s, 2), 2000);
});
