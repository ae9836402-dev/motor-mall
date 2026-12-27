import test from 'node:test';
import assert from 'node:assert/strict';
import { flagged, checkImage } from '../functions/_shared/image-check.js';

test('نتيجة الفحص، وغياب الخدمة لا يعطل الرفع', async () => {
  assert.equal(flagged('YES'), true);
  assert.equal(flagged('No.'), false);
  assert.equal(await checkImage({}, new ArrayBuffer(1), 'image/png', 'k', 'u'), undefined);
});
