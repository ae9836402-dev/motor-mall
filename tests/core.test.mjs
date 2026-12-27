import test from 'node:test';
import assert from 'node:assert/strict';
import { loadModules, compose } from '../public/core/registry.js';
import { parsePath } from '../public/core/router.js';
import { modules } from '../public/config/modules.js';

const fake = (defs) => async (id) => { if (!defs[id]) throw new Error('missing'); return { default: defs[id] }; };
const on = (...ids) => ids.map((id) => ({ id, enabled: true }));

test('موديول معطّل لا يتحمّل', async () => {
  const { active } = await loadModules([{ id: 'a', enabled: false }, ...on('b')], fake({ a: { id: 'a' }, b: { id: 'b' } }));
  assert.deepEqual(active.map((m) => m.id), ['b']);
});
test('موديول بايظ لا يوقف غيره، والمعتمد عليه يتخطى', async () => {
  const { active, skipped } = await loadModules(on('gone', 'child', 'ok'), fake({ child: { id: 'child', requires: ['gone'] }, ok: { id: 'ok' } }));
  assert.deepEqual(active.map((m) => m.id), ['ok']);
  assert.equal(skipped.length, 2);
});
test('المسار المكرر يتسجل كخطأ', () => {
  assert.equal(compose([{ id: 'a', routes: { '/x': () => 1 } }, { id: 'b', routes: { '/x': () => 2 } }]).errors.length, 1);
});
test('قراءة المسار', () => {
  assert.equal(parsePath(''), '/');
  assert.equal(parsePath('#/demo/?a=1'), '/demo');
});
test('الموديولات الفعلية تتحمّل، وحذف demo لا يكسر الرئيسية', async () => {
  for (const list of [modules, modules.filter((m) => m.id !== 'demo')]) {
    const { active, skipped } = await loadModules(list, (id) => import(`../public/modules/${id}/index.js`));
    assert.equal(skipped.length, 0);
    assert.ok(compose(active).routes.has('/'));
  }
});
