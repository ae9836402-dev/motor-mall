import test from 'node:test';
import assert from 'node:assert/strict';
import { push } from '../functions/_shared/notify.js';
import { onRequestPost } from '../functions/api/notify.js';

test('التنبيه يرفض عنوانًا غير معروف، والإرسال يتطلب دخول', async () => {
  assert.equal(await push({ VAPID_PUBLIC: 'a', VAPID_PRIVATE: '{}' }, 'https://evil.example/x'), false);
  const res = await onRequestPost({ request: new Request('https://x/api/notify', { method: 'POST' }), env: {} });
  assert.equal(res.status, 401);
});
