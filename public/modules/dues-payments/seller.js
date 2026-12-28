import { el, field, card } from '../../core/dom.js';
import { upload } from './api.js';

export const methods = ['fawry', 'vodafone', 'instapay', 'bank'];

export async function seller({ t }, fb, uid) {
  const { doc, getDoc, collection, query, where, getDocs, addDoc, serverTimestamp } = fb.store;
  const info = (await getDoc(doc(fb.db, 'settings', 'payMethods'))).data() ?? {};
  const open = methods.filter((m) => info[m]);
  const history = (await getDocs(query(collection(fb.db, 'duesProofs'), where('uid', '==', uid)))).docs.map((d) => d.data());
  const list = history.map((p) => el('p', { textContent: `${p.amount} · ${t(`dues-payments.${p.method}`)} · ${t(`dues-payments.${p.status}`)} ${p.reason}` }));
  if (!open.length) return el('details', {}, el('summary', { textContent: t('dues-payments.pay') }), card(t('dues-payments.noMethods')), ...list);
  const method = el('select', {}, ...open.map((m) => el('option', { value: m, textContent: `${t(`dues-payments.${m}`)}: ${info[m]}` })));
  const amount = el('input', { type: 'number', min: '1', step: '0.01', required: true });
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png', required: true });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn', textContent: t('dues-payments.send') });
  const form = el('form', { className: 'card stack' }, field(t('dues-payments.method'), method), field(t('dues-payments.amount'), amount), field(t('dues-payments.proof'), file), button, note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    try {
      const key = await upload(fb, file.files[0]);
      await addDoc(collection(fb.db, 'duesProofs'), { uid, method: method.value, amount: Number(amount.value), key, status: 'pending', reason: '', createdAt: serverTimestamp() });
      note.textContent = t('dues-payments.sent');
      form.reset();
    } catch (error) { console.error(error); note.textContent = t('failed'); }
    button.disabled = false;
  });
  return el('details', {}, el('summary', { textContent: t('dues-payments.pay') }), form, ...list);
}
