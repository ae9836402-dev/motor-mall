import test from 'node:test';
import assert from 'node:assert/strict';
import { due, onRequestPost } from '../functions/api/followup.js';

test('سؤال ثم تذكير واحد', async () => {
  const day = 864e5, order = { shippedAt: new Date(0).toISOString() };
  assert.equal(due(order, 3, 2 * day), false);
  assert.equal(due(order, 3, 3 * day), true);
  assert.equal(due({ ...order, followups: 1 }, 3, 3 * day), false);
  assert.equal(due({ ...order, followups: 2 }, 3, 30 * day), false);
  const res = await onRequestPost({ request: new Request('https://x/api/followup', { method: 'POST' }), env: {} });
  assert.equal(res.status, 401);
});
