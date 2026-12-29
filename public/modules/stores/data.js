export const mine = async (fb, uid) => (await fb.store.getDocs(fb.store.query(
  fb.store.collection(fb.db, 'stores'), fb.store.where('ownerId', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const one = async (fb, id) => (await fb.store.getDoc(fb.store.doc(fb.db, 'stores', id))).data() ?? null;
export async function all(fb) {
  const { getDocs, query, collection, limit, startAfter } = fb.store;
  const found = [];
  for (let last; ;) {
    const { docs } = await getDocs(query(collection(fb.db, 'stores'), ...(last ? [startAfter(last)] : []), limit(100)));
    found.push(...docs.map((d) => ({ id: d.id, ...d.data() })));
    if (docs.length < 100) return found;
    last = docs.at(-1);
  }
}
export const save = (fb, id, data) => fb.store.setDoc(fb.store.doc(fb.db, 'stores', id), data, { merge: true });
