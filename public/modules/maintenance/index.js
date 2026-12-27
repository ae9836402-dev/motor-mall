import { page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser, isAdmin } from '../../core/session.js';
import { words } from '../../core/i18n.js';

// الأدمن وصفحة الدخول يفضلوا مفتوحين.
async function guard({ t }, path) {
  if (path === '/login' || path === '/admin') return null;
  const fb = await getFirebase();
  if (!fb || !(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data()?.maintenanceOn) return null;
  const user = await currentUser(fb);
  if (user && await isAdmin(fb, user.uid)) return null;
  return page(t('maintenance.title'), t('maintenance.text'));
}

export default {
  id: 'maintenance',
  slots: { guard: [{ check: guard }] },
  strings: words({ title: ['الموقع تحت الصيانة', 'Under maintenance'], text: ['هنرجع قريب.', 'Back soon.'] }),
};
