import test from 'node:test';
import assert from 'node:assert/strict';
import { defaults, parse } from '../public/modules/categories/logic.js';
import { checkPart, filterParts } from '../public/modules/parts/logic.js';
import { onRequest } from '../functions/api/image.js';

test('14 قسم معتمد', () => {
  assert.equal(parse(defaults).length, 14);
  assert.equal(parse('غلط').length, 0);
});
test('التحقق من القطعة والبحث', () => {
  assert.equal(checkPart({ title: 'تيل فرامل', price: 0, stock: 1 }), 'errPrice');
  const parts = [{ title: 'تيل', category: 'brakes', price: 500 }, { title: 'بطارية', category: 'electric', price: 100 }];
  assert.equal(filterParts(parts, { cat: 'brakes' }).length, 1);
  assert.equal(filterParts(parts, { sort: 'cheap' })[0].title, 'بطارية');
});
test('رفع صورة بدون دخول مرفوض، ومفتاح غلط مرفوض', async () => {
  const call = (url, method) => onRequest({ request: new Request(url, { method }), env: {} });
  assert.equal((await call('https://x/api/image', 'POST')).status, 401);
  assert.equal((await call('https://x/api/image?key=kyc/u/front', 'GET')).status, 400);
});
