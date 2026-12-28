const rows = async (fb, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'parts'), ...rules)))
  .docs.map((d) => ({ id: d.id, ...d.data() }));
export const limits = async (fb) => ({ pageSize: 12, maxParts: 0, ...(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'limits')).catch(() => null))?.data() });
// maxParts = 0 يعني من غير حد (الافتراضي).
export async function visible(fb) {
  const { maxParts } = await limits(fb);
  const { getDocs, query, collection, where, limit, startAfter } = fb.store;
  const found = [];
  let last;
  for (;;) {
    const size = maxParts ? Math.min(300, maxParts - found.length) : 300;
    const { docs } = await getDocs(query(collection(fb.db, 'parts'), where('active', '==', true), ...(last ? [startAfter(last)] : []), limit(size)));
    found.push(...docs.map((d) => ({ id: d.id, ...d.data() })));
    last = docs.at(-1);
    if (docs.length < size || (maxParts && found.length >= maxParts)) return found;
  }
}
export const owned = (fb, uid) => rows(fb, fb.store.where('ownerId', '==', uid));
export const one = async (fb, id) => (await fb.store.getDoc(fb.store.doc(fb.db, 'parts', id))).data() ?? null;
export const save = (fb, id, data) => fb.store.setDoc(id ? fb.store.doc(fb.db, 'parts', id) : fb.store.doc(fb.store.collection(fb.db, 'parts')), data);
export const remove = (fb, id) => fb.store.deleteDoc(fb.store.doc(fb.db, 'parts', id));
export async function uploadImage(fb, file) {
  const res = await fetch('/api/image', { method: 'POST', body: file, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return (await res.json()).key;
}
