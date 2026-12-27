import test from 'node:test';
import assert from 'node:assert/strict';
import { seal, open } from '../functions/api/national-id.js';

test('الرقم القومي يتشفر ويتفك لصاحبه فقط', async () => {
  const cipher = await seal('29001011234567', 'u1', 'secret');
  assert.ok(!cipher.includes('29001011234567'));
  assert.equal(await open(cipher, 'u1', 'secret'), '29001011234567');
  await assert.rejects(open(cipher, 'u2', 'secret'));
});
