import test from 'node:test';
import assert from 'node:assert/strict';
import { clean, defaults } from '../public/modules/settings/logic.js';
import { onRequest } from '../functions/api/kyc-image.js';

test('الدفع أونلاين مقفول، والقيم الغلط ترجع للافتراضي', () => {
  assert.equal(clean(null).onlinePaymentOn, false);
  assert.equal(clean({ commissionPercent: 500 }).commissionPercent, defaults.commissionPercent);
});
test('الصور: مرفوضة بدون دخول، ولغير الأدمن', async () => {
  const run = (headers) => onRequest({ request: new Request('https://x/api/kyc-image?uid=abc&side=front', { headers }), env: {} });
  assert.equal((await run({})).status, 401);
  const real = globalThis.fetch;
  globalThis.fetch = async (url) => (String(url).includes('identitytoolkit')
    ? Response.json({ users: [{ localId: 'u1' }] }) : new Response(null, { status: 403 }));
  try { assert.equal((await run({ Authorization: 'Bearer t' })).status, 403); }
  finally { globalThis.fetch = real; }
});
