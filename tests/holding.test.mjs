import test from 'node:test';
import assert from 'node:assert/strict';
import { isHeld } from '../functions/_shared/holding.js';
import { inject } from '../functions/_shared/seo.js';

test('الحجز حسب نظام الربح', () => {
  assert.equal(isHeld({}, { balance: 10000 }), true);
  assert.equal(isHeld({}, { balance: 9999 }), false);
  assert.equal(isHeld({ subscriptionMode: true }, null, null, 10), false);
  assert.equal(isHeld({ subscriptionMode: true }, null, { until: 5 }, 10), true);
  assert.equal(isHeld({ subscriptionMode: true }, { balance: 999999 }, { until: 20 }, 10), false);
});
test('عنوان الصفحة المستقلة آمن', () => {
  const out = inject('<head><title>x</title></head>', { title: '<b>', description: 'd', url: 'u' });
  assert.ok(out.includes('&lt;b&gt;') && !out.includes('<title>x'));
});
