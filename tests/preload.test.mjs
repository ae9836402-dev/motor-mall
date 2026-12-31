import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { apply } from '../scripts/preload.mjs';

test('قائمة التحميل المسبق محدثة', () => {
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.equal(apply(html), html, 'شغّل npm run preload');
});
