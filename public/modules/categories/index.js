import { subName } from '../../core/subs.js';
import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { defaults, parse } from './logic.js';

const ref = (fb) => fb.store.doc(fb.db, 'settings', 'categories');
// لو قاعدة البيانات وقعت تظهر الأقسام الافتراضية.
const load = () => safely(async () => {
  const fb = await getFirebase();
  const saved = fb && (await fb.store.getDoc(ref(fb))).data()?.text;
  return parse(saved || defaults);
}, parse(defaults), 5000);

const grid = async (ctx) => el('div', { className: 'grid' }, ...(await load()).map((c) =>
  el('a', { className: 'card', href: `#/parts?cat=${c.id}` }, el('strong', { textContent: c[ctx.lang] }), el('p', { textContent: c.subs.map((s) => subName(s, ctx.lang)).join(ctx.lang === 'en' ? ', ' : '، ') }))));

async function edit({ t }, fb) {
  const area = el('textarea', { rows: 14, value: (await fb.store.getDoc(ref(fb))).data()?.text || defaults });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'button', className: 'btn', textContent: t('categories.save'), onclick: async () => {
    if (!parse(area.value).length) return void (note.textContent = t('categories.bad'));
    try { await fb.store.setDoc(ref(fb), { text: area.value }); note.textContent = t('categories.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  return el('div', { className: 'card' }, el('p', { textContent: t('categories.help') }), area, button, note);
}

export default {
  id: 'categories',
  routes: { '/categories': async (ctx) => page(ctx.t('categories.title'), ctx.t('categories.intro'), await grid(ctx)) },
  nav: [{ path: '/categories', label: 'categories.title', order: 10 }],
  slots: {
    'categories:source': [{ load }],
    'home:sections': [{ order: 10, render: grid }],
    'admin:tabs': [{ order: 40, label: 'categories.title', render: edit }],
  },
  strings: words({ title: ['الأقسام', 'Categories'], intro: ['اختار القسم وشوف القطع.', 'Pick a category.'], help: ['سطر لكل قسم: id|عربي|English|فرعي، فرعي. متغيرش الـ id لقسم فيه قطع.', 'One per line: id|Arabic|English|subs. Keep ids.'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], bad: ['الصيغة غلط.', 'Invalid format.'] }),
};
