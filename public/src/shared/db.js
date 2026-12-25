// كل قراءة وكتابة في قاعدة البيانات من هنا
import { getFirebase } from './firebase.js';

export async function list(name, field, value) {
  const { db, dbSdk: s } = await getFirebase();
  const ref = s.collection(db, name);
  const snap = await s.getDocs(field ? s.query(ref, s.where(field, '==', value)) : ref);
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
}
export async function getOne(name, id) {
  const { db, dbSdk: s } = await getFirebase();
  const snap = await s.getDoc(s.doc(db, name, id));
  return snap.exists() ? { id, ...snap.data() } : null;
}
export async function save(name, data, id) {
  const { db, dbSdk: s } = await getFirebase();
  if (id) return s.setDoc(s.doc(db, name, id), data, { merge: true });
  return s.addDoc(s.collection(db, name), data);
}
export async function remove(name, id) {
  const { db, dbSdk: s } = await getFirebase();
  return s.deleteDoc(s.doc(db, name, id));
}
