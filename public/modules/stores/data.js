export const mine = async (fb, uid) => (await fb.store.getDocs(fb.store.query(
  fb.store.collection(fb.db, 'stores'), fb.store.where('ownerId', '==', uid)))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const one = async (fb, id) => (await fb.store.getDoc(fb.store.doc(fb.db, 'stores', id))).data() ?? null;
export const all = async (fb) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'stores'), fb.store.limit(100)))).docs.map((d) => ({ id: d.id, ...d.data() }));
export const save = (fb, id, data) => fb.store.setDoc(fb.store.doc(fb.db, 'stores', id), data, { merge: true });
