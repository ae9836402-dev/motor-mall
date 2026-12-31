// شارة التحقق على صفحة المتجر وصفحة القطعة.
import { el } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';

export async function badge({ t }, ownerId) {
  const fb = await getFirebase();
  if (!fb || !ownerId) return null;
  const ok = (await fb.store.getDoc(fb.store.doc(fb.db, 'verified', ownerId))).exists();
  return el('p', { className: `verify ${ok ? 'ok' : 'wait'}`, textContent: t(ok ? 'sellers.badgeOk' : 'sellers.badgeWait') });
}
