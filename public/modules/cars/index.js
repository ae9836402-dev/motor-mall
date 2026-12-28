import { el } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { parseCars } from '../../core/cars.js';
import { defaults } from './logic.js';

const ref = (fb) => fb.store.doc(fb.db, 'settings', 'cars');
const load = () => safely(async () => {
  const fb = await getFirebase();
  return parseCars((fb && (await fb.store.getDoc(ref(fb))).data()?.text) || defaults);
}, parseCars(defaults), 5000);

async function edit({ t }, fb) {
  const area = el('textarea', { rows: 16, value: (await fb.store.getDoc(ref(fb))).data()?.text || defaults });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'button', className: 'btn', textContent: t('cars.save'), onclick: async () => {
    if (!parseCars(area.value).length) return void (note.textContent = t('cars.bad'));
    try { await fb.store.setDoc(ref(fb), { text: area.value }); note.textContent = t('cars.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  return el('div', { className: 'card stack' }, el('p', { textContent: t('cars.help') }), area, button, note);
}

export default {
  id: 'cars',
  slots: { 'cars:source': [{ load }], 'admin:tabs': [{ order: 41, label: 'cars.title', render: edit }] },
  strings: words({ title: ['العربيات', 'Cars'], help: ['سطر لكل ماركة: الماركة|موديل، موديل', 'One make per line: make|model, model'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'], bad: ['الصيغة غلط.', 'Invalid format.'] }),
};
