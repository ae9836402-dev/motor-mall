import test from 'node:test';
import assert from 'node:assert';
import { canComplain } from '../public/src/features/returns/returns.logic.js';
import { commissionFor, defaults } from '../public/src/features/dues/dues.logic.js';

test('الشكوى بعد مدة التفاوض', () => { assert.ok(!canComplain(0, 3, 86400000)); assert.ok(canComplain(0, 3, 3 * 86400000)); });
test('فترة بدون عمولة', () => assert.equal(commissionFor({ ...defaults, freeUntilMs: 10 }, 100, {}, 5), 0));
test('نسبة خاصة', () => assert.equal(commissionFor(defaults, 1000, { commissionValue: 3 }), 30));
