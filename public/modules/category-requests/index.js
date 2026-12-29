import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

const seller = ({ t }, fb, uid) => el('details', {}, el('summary', { textContent: t('category-requests.ask') }),
  textForm(t, t('category-requests.name'), t('category-requests.send'), (text) => fb.store.addDoc(fb.store.collection(fb.db, 'categoryRequests'), { uid, text })));

async function admin({ t }, fb) {
  const found = (await fb.store.getDocs(fb.store.collection(fb.db, 'categoryRequests'))).docs;
  return found.length ? el('div', {}, el('p', { textContent: t('category-requests.help') }), ...found.map((d) => el('div', { className: 'card' },
    el('p', { textContent: d.data().text }), choice(t, t('category-requests.done'), () => fb.store.deleteDoc(d.ref))))) : card(t('category-requests.none'));
}

export default {
  id: 'category-requests',
  requires: ['categories', 'stores'],
  slots: { 'store:manage': [{ order: 90, label: 'category-requests.title', render: seller }], 'admin:tabs': [{ order: 41, label: 'category-requests.title', render: admin }] },
  strings: words({ title: ['طلبات التصنيف', 'Category requests'], ask: ['اطلب تصنيف جديد', 'Request a category'], name: ['اسم التصنيف ومكانه', 'Category name'], send: ['ابعت', 'Send'], help: ['ضيفه من تبويب الأقسام، وبعدين علّمه تم.', 'Add it in Categories, then mark done.'], done: ['تم', 'Done'], none: ['مفيش طلبات.', 'No requests.'] }),
};
