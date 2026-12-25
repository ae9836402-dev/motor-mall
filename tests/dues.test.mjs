import test from 'node:test';
import assert from 'node:assert';
import { commissionFor, discountFor, defaults } from '../public/src/features/dues/dues.logic.js';

test('عمولة 5%', () => assert.equal(commissionFor(defaults, 200), 10));
test('خصم 10%', () => assert.equal(discountFor(255, 10), 25));
