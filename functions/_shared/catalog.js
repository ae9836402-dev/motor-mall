// نسخة محفوظة من القطع في R2: الزوار يقروا منها بدل Firestore.
const KEY = 'catalog/parts.json';
const clean = ({ updateTime, ...part }) => part;
export const read = async (env) => { const object = await env.KYC.get(KEY); return object ? JSON.parse(await object.text()) : null; };
const write = (env, snapshot) => env.KYC.put(KEY, JSON.stringify(snapshot));

export async function rebuild(env, db) {
  const cfg = (await db.get('settings/limits')) ?? {};
  const hours = cfg.cacheHours ?? 6;
  const parts = hours ? (await db.find('parts', 'active', true)).map(clean) : [];
  const paused = hours ? (await db.find('stores', 'paused', true)).map((s) => s.id) : [];
  const snapshot = { builtAt: Date.now(), hours, maxParts: cfg.maxParts ?? 0, paused, parts };
  await write(env, snapshot);
  return snapshot;
}
// قطعة واحدة اتغيرت: قراءة واحدة بدل إعادة قراءة الكل.
export async function patch(env, db, id) {
  const snapshot = await read(env);
  if (!snapshot?.hours) return;
  const part = await db.get(`parts/${id}`);
  snapshot.parts = snapshot.parts.filter((p) => p.id !== id);
  if (part?.active) snapshot.parts.push({ id, ...clean(part) });
  await write(env, snapshot);
}
// متجر اتوقف أو رجع: قراءة واحدة.
export async function patchStore(env, db, id) {
  const snapshot = await read(env);
  if (!snapshot?.hours) return;
  const store = await db.get(`stores/${id}`);
  snapshot.paused = (snapshot.paused ?? []).filter((x) => x !== id);
  if (store?.paused) snapshot.paused.push(id);
  await write(env, snapshot);
}
export { write };
