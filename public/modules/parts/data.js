import { touch } from '../../core/catalog.js';
const rows = async (fb, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'parts'), ...rules)))
  .docs.map((d) => ({ id: d.id, ...d.data() }));
let memo;
export const limits = (fb) => (memo ??= loadLimits(fb));
const loadLimits = async (fb) => ({ pageSize: 12, maxParts: 0, ...(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'limits')).catch(() => null))?.data() });
// maxParts = 0 يعني من غير حد (الافتراضي).
export async function visible(fb) {
  // النسخة المحفوظة أولًا (من غير أي قراءة Firestore)، ولو مش متاحة نقرا مباشرة.
  const saved = await fetch('/api/catalog').then((r) => (r.ok ? r.json() : null)).catch(() => null);
  if (saved?.parts) {
    const open = saved.parts.filter((p) => !saved.paused?.includes(p.storeId));
    return saved.maxParts ? open.slice(0, saved.maxParts) : open;
  }
  const { maxParts } = await limits(fb);
  const { getDocs, query, collection, where, limit, startAfter } = fb.store;
  const found = [];
  let last;
  const paused = new Set((await getDocs(query(collection(fb.db, 'stores'), where('paused', '==', true)))).docs.map((d) => d.id));
  const open = () => found.filter((p) => !paused.has(p.storeId));
  for (;;) {
    const size = maxParts ? Math.min(300, maxParts - found.length) : 300;
    const { docs } = await getDocs(query(collection(fb.db, 'parts'), where('active', '==', true), ...(last ? [startAfter(last)] : []), limit(size)));
    found.push(...docs.map((d) => ({ id: d.id, ...d.data() })));
    last = docs.at(-1);
    if (docs.length < size || (maxParts && found.length >= maxParts)) return open();
  }
}
export const owned = (fb, uid) => rows(fb, fb.store.where('ownerId', '==', uid));
export const one = async (fb, id) => (await fb.store.getDoc(fb.store.doc(fb.db, 'parts', id))).data() ?? null;
export async function save(fb, id, data) {
  const ref = id ? fb.store.doc(fb.db, 'parts', id) : fb.store.doc(fb.store.collection(fb.db, 'parts'));
  await fb.store.setDoc(ref, data);
  await touch(fb, { id: ref.id });
}
export const remove = async (fb, id) => { await fb.store.deleteDoc(fb.store.doc(fb.db, 'parts', id)); await touch(fb, { id }); };
export async function uploadImage(fb, file) {
  const res = await fetch('/api/image', { method: 'POST', body: file, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return (await res.json()).key;
}
