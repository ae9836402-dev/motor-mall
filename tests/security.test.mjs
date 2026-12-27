import test from 'node:test';
import assert from 'node:assert/strict';
import { allow } from '../functions/api/_middleware.js';
import { fingerprint } from '../functions/api/national-id.js';

test('حد الطلبات', () => {
  for (let i = 0; i < 30; i++) assert.equal(allow('ip', 1000), true);
  assert.equal(allow('ip', 1000), false);
  assert.equal(allow('ip', 62000), true);
});
test('بصمة الرقم ثابتة ومختلفة لكل رقم', async () => {
  assert.equal(await fingerprint('1', 's'), await fingerprint('1', 's'));
  assert.notEqual(await fingerprint('1', 's'), await fingerprint('2', 's'));
});
