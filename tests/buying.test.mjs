import test from 'node:test';
import assert from 'node:assert';
import { addItem } from '../public/src/features/cart/cart.logic.js';
import { nextStatuses } from '../public/src/features/orders/orders.logic.js';

test('السلة ماتعديش المخزون', () => assert.equal(addItem([{ partId: 'a', qty: 2 }], 'a', 2)[0].qty, 2));
test('العميل مايقدرش يقبل الطلب', () => assert.deepEqual(nextStatuses('customer', 'accepted'), []));
