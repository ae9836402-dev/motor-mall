import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost } from '../functions/api/ai-article.js';

test('المقال مرفوض بدون دخول', async () => {
  const res = await onRequestPost({ request: new Request('https://x/api/ai-article', { method: 'POST' }), env: {} });
  assert.equal(res.status, 401);
});
