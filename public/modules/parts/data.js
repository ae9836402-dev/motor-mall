const rows = async (fb, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'parts'), ...rules)))
  .docs.map((d) => ({ id: d.id, ...d.data() }));
export const visible = (fb) => rows(fb, fb.store.where('active', '==', true), fb.store.limit(200));
export const owned = (fb, uid) => rows(fb, fb.store.where('ownerId', '==', uid));
export const one = async (fb, id) => (await fb.store.getDoc(fb.store.doc(fb.db, 'parts', id))).data() ?? null;
export const save = (fb, id, data) => fb.store.setDoc(id ? fb.store.doc(fb.db, 'parts', id) : fb.store.doc(fb.store.collection(fb.db, 'parts')), data);
export const remove = (fb, id) => fb.store.deleteDoc(fb.store.doc(fb.db, 'parts', id));
export async function uploadImage(fb, file) {
  const res = await fetch('/api/image', { method: 'POST', body: file, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return (await res.json()).key;
}
