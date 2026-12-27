import test from 'node:test';
import assert from 'node:assert/strict';
import { safely } from '../public/core/safe.js';
import { loadModules, compose } from '../public/core/registry.js';
import { checkSignup, errorKey } from '../public/modules/auth/logic.js';

test('عملية معلقة أو واقعة ترجع البديل', async () => {
  assert.equal(await safely(() => new Promise(() => {}), 'x', 20), 'x');
  assert.equal(await safely(() => { throw new Error('boom'); }, 'y'), 'y');
});
test('موديول معلق لا يوقف غيره', async () => {
  const { active, skipped } = await loadModules([{ id: 'slow', enabled: true }, { id: 'ok', enabled: true }],
    (id) => (id === 'slow' ? new Promise(() => {}) : Promise.resolve({ default: { id } })), 20);
  assert.deepEqual(active.map((m) => m.id), ['ok']);
  assert.equal(skipped[0].id, 'slow');
});
test('موديول تعريفه غلط يترفض لوحده', () => {
  const { routes } = compose([{ id: 'bad', nav: 5, routes: { '/bad': () => 1 } }, { id: 'ok', routes: { '/': () => 1 } }]);
  assert.deepEqual([...routes.keys()], ['/']);
});
test('التحقق من التسجيل والأخطاء', () => {
  const good = { name: 'أحمد', email: 'a@b.co', phone: '01000000000', password: '12345678' };
  assert.equal(checkSignup(good), null);
  assert.equal(checkSignup({ ...good, phone: 'abc' }), 'errPhone');
  assert.equal(errorKey({ code: 'zzz' }), 'errUnknown');
});
