import test from 'node:test';
import assert from 'node:assert/strict';
import { rebuild, patch, read } from '../functions/_shared/catalog.js';
import { onRequestGet } from '../functions/api/catalog.js';

test('النسخة المحفوظة: الزيارات من غير قراءة، والتعديل بقراءة واحدة', async () => {
  let file, reads = 0;
  const env = { KYC: { get: async () => (file ? { text: async () => file } : null), put: async (_k, v) => { file = v; } } };
  const parts = { a: { title: 'a', active: true }, b: { title: 'b', active: true } };
  const db = {
    get: async (path) => { if (path.startsWith('settings')) return null; reads++; return parts[path.split('/')[1]] ?? null; },
    find: async (name) => { if (name !== 'parts') return []; reads += 2; return Object.entries(parts).map(([id, p]) => ({ id, ...p })); },
  };
  await rebuild(env, db);
  for (let i = 0; i < 5; i++) assert.equal((await (await onRequestGet({ env })).json()).parts.length, 2);
  assert.equal(reads, 2);
  parts.b.active = false;
  await patch(env, db, 'b');
  assert.equal(reads, 3);
  assert.deepEqual((await read(env)).parts.map((p) => p.id), ['a']);
});
