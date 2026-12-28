import { el, field, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { choice } from '../../core/textform.js';

const clean = (code) => String(code).trim().toUpperCase();
async function find(fb, raw) {
  const code = clean(raw);
  if (!/^[A-Z0-9]{3,20}$/.test(code)) return null;
  const data = (await fb.store.getDoc(fb.store.doc(fb.db, 'coupons', code))).data();
  return data?.active ? { code, ...data } : null;
}

async function manage({ t }, fb, uid) {
  const { collection, query, where, getDocs, setDoc, doc, updateDoc } = fb.store;
  const mine = (await getDocs(query(collection(fb.db, 'coupons'), where('ownerId', '==', uid)))).docs;
  const code = el('input', { required: true, pattern: '[A-Za-z0-9]{3,20}' });
  const percent = el('input', { type: 'number', min: '1', max: '90', step: '1', required: true });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, field(t('coupons.code'), code), field(t('coupons.percent'), percent), el('button', { type: 'submit', textContent: t('coupons.add') }), note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try { await setDoc(doc(fb.db, 'coupons', clean(code.value)), { ownerId: uid, percent: Number(percent.value), active: true }); dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (error) { console.error(error); note.textContent = t('coupons.taken'); }
  });
  return el('details', {}, el('summary', { textContent: t('coupons.title') }), form, ...(mine.length ? mine.map((d) => el('div', { className: 'card filters' },
    el('strong', { textContent: `${d.id} · ${d.data().percent}%` }),
    choice(t, t(d.data().active ? 'coupons.stop' : 'coupons.start'), () => updateDoc(d.ref, { active: !d.data().active })))) : [card(t('coupons.none'))]));
}

export default {
  id: 'coupons',
  requires: ['orders', 'stores'],
  slots: { 'checkout:coupon': [{ find }], 'store:manage': [{ order: 50, label: 'coupons.title', render: manage }] },
  strings: words({ title: ['الكوبونات', 'Coupons'], code: ['الكود (حروف إنجليزية وأرقام)', 'Code'], percent: ['نسبة الخصم %', 'Discount %'], add: ['إضافة', 'Add'], taken: ['الكود مستخدم أو غير صالح.', 'Code taken or invalid.'], stop: ['إيقاف', 'Stop'], start: ['تشغيل', 'Start'], none: ['مفيش كوبونات.', 'No coupons.'] }),
};
