import test from 'node:test';
import assert from 'node:assert/strict';
import { price } from '../public/modules/orders/price.js';

test('الكوبون يطبق على قطع صاحبه فقط', () => {
  const part = { price: 450, ownerId: 's1' };
  assert.deepEqual(price(part, 2, { code: 'A10', ownerId: 's1', percent: 10 }), { total: 810, discount: 90, coupon: 'A10' });
  assert.deepEqual(price(part, 2, { code: 'B', ownerId: 's2', percent: 10 }), { total: 900 });
});
