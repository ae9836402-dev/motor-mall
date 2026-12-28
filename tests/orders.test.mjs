import test from 'node:test';
import assert from 'node:assert/strict';
import { add, clampQty, read } from '../public/modules/cart/logic.js';
import { checkShipping, nextStatuses } from '../public/modules/orders/logic.js';

test('السلة: بدون تكرار، وكمية محدودة، وتخزين مقفول لا يكسرها', () => {
  assert.equal(add(add([], 'a'), 'a').length, 1);
  assert.equal(clampQty(500), 99);
  assert.deepEqual(read(), []);
});
test('الشحن والحالات', () => {
  const s = { name: 'أحمد علي', governorate: 'الدقهلية', city: 'المنصورة', address: 'شارع الجمهورية', phone: '01000000000', altPhone: '' };
  assert.equal(checkShipping(s), null);
  assert.equal(checkShipping({ ...s, phone: '1' }), 'errPhone');
  assert.deepEqual(nextStatuses('pending', 'buyer'), ['cancelled']);
  assert.deepEqual(nextStatuses('completed', 'seller'), []);
});
