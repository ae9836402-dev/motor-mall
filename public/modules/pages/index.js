// صفحات ثابتة يكتب نصها الأدمن.
import { el, page, card } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { words } from '../../core/i18n.js';
import defaults from './defaults.js';

const ids = ['about', 'contact', 'privacy', 'terms', 'refund', 'content-policy'];
const ref = (fb, id) => fb.store.doc(fb.db, 'pages', id);

const view = (id) => async ({ t, lang }) => {
  const fb = await getFirebase();
  const text = fb && (await fb.store.getDoc(ref(fb, id))).data()?.text;
  return page(t(`pages.${id}`), '', el('div', { className: 'card pre', textContent: text || defaults[id]?.[lang] || t('pages.empty') }));
};

async function edit({ t }, fb) {
  return el('div', {}, ...await Promise.all(ids.map(async (id) => {
    const area = el('textarea', { rows: 6, maxLength: 20000, value: (await fb.store.getDoc(ref(fb, id))).data()?.text ?? '' });
    const note = el('span', {});
    const save = el('button', { type: 'button', textContent: t('pages.save'), onclick: async () => {
      try { await fb.store.setDoc(ref(fb, id), { text: area.value }); note.textContent = t('pages.saved'); }
      catch (error) { console.error(error); note.textContent = t('failed'); }
    } });
    return el('details', {}, el('summary', { textContent: t(`pages.${id}`) }), area, save, note);
  })));
}

export default {
  id: 'pages',
  routes: Object.fromEntries(ids.map((id) => [`/${id}`, view(id)])),
  slots: {
    footer: ids.map((id, order) => ({ order, path: `/${id}`, label: `pages.${id}` })),
    'admin:tabs': [{ order: 80, label: 'pages.title', render: edit }],
  },
  strings: words({ title: ['الصفحات', 'Pages'], 'content-policy': ['سياسة المحتوى', 'Content policy'], about: ['عن الموقع', 'About'], contact: ['تواصل معنا', 'Contact'], privacy: ['الخصوصية', 'Privacy'], terms: ['الشروط', 'Terms'], refund: ['الاسترجاع', 'Refunds'], empty: ['المحتوى لسه متكتبش.', 'No content yet.'], save: ['حفظ', 'Save'], saved: ['تم.', 'Saved.'] }),
};
