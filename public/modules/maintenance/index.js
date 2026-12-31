import { page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser, isAdmin } from '../../core/session.js';
import { words } from '../../core/i18n.js';

// الأدمن وصفحة الدخول يفضلوا مفتوحين.
async function guard({ t }, path) {
  if (path === '/login' || path === '/admin') return null;
  const fb = await getFirebase();
  if (!fb) return null;
  const read = async () => {
    const on = !!(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data()?.maintenanceOn;
    try { sessionStorage.setItem('maintenance', on ? '1' : '0'); } catch { /* التخزين مقفول */ }
    return on;
  };
  let saved = null;
  try { saved = sessionStorage.getItem('maintenance'); } catch { /* التخزين مقفول */ }
  // آخر حالة معروفة «شغال»: ما نعطلش الصفحة، ونحدّثها في الخلفية.
  if (saved !== '1') { read().then((on) => on && dispatchEvent(new HashChangeEvent('hashchange'))).catch(() => {}); return null; }
  if (!(await read())) return null;
  const user = await currentUser(fb);
  if (user && await isAdmin(fb, user.uid)) return null;
  return page(t('maintenance.title'), t('maintenance.text'));
}

export default {
  id: 'maintenance',
  slots: { guard: [{ check: guard }] },
  strings: words({ title: ['الموقع تحت الصيانة', 'Under maintenance'], text: ['هنرجع قريب.', 'Back soon.'] }),
};
