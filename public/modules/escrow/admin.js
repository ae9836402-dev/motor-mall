import { el, field, card } from '../../core/dom.js';
import { choice } from '../../core/textform.js';
import { call, config } from './api.js';

export async function adminTab({ t }, fb) {
  const { query, collection, where, getDocs, setDoc, doc } = fb.store;
  const cfg = await config(fb);
  const check = (key) => el('input', { type: 'checkbox', checked: cfg[key] });
  const number = (key) => el('input', { type: 'number', min: '0', step: 'any', value: cfg[key] });
  const inputs = { online: check('online'), cod: check('cod'), minWithdrawal: number('minWithdrawal'), feePercent: number('feePercent'), autoDays: number('autoDays') };
  const note = el('p', { role: 'status' });
  const save = el('button', { type: 'button', className: 'btn', textContent: t('escrow.save'), onclick: async () => {
    const value = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.type === 'checkbox' ? i.checked : Number(i.value)]));
    if (!value.online && !value.cod) return void (note.textContent = t('escrow.one'));
    try { await setDoc(doc(fb.db, 'settings', 'escrow'), value); note.textContent = t('escrow.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  const [held, waiting] = await Promise.all([
    getDocs(query(collection(fb.db, 'escrow'), where('status', 'in', ['held', 'frozen', 'waiting']))),
    getDocs(query(collection(fb.db, 'withdrawals'), where('status', '==', 'pending')))]);
  return el('div', {}, el('div', { className: 'card stack' }, ...Object.entries(inputs).map(([k, i]) => field(t(`escrow.${k}`), i)), save, note),
    el('h2', { textContent: t('escrow.heldTitle') }), ...(held.docs.length ? held.docs.map((d) => el('div', { className: 'card filters' },
      el('a', { href: `#/order?id=${d.id}`, textContent: `${d.data().title} · ${d.data().amount / 100} · ${t(`escrow.${d.data().status}`)}` }),
      ...['paySeller', 'refund', 'refundLessShipping'].map((verdict) => choice(t, t(`escrow.${verdict}`), () => call(fb, { action: 'resolve', id: d.id, verdict }))))) : [card(t('escrow.none'))]),
    el('h2', { textContent: t('escrow.withdrawals') }), ...(waiting.docs.length ? waiting.docs.map((d) => el('div', { className: 'card filters' },
      el('span', { textContent: `${d.data().net / 100} · ${t(`escrow.${d.data().method}`)} · ${d.data().account}` }),
      ...['paid', 'rejected'].map((status) => choice(t, t(`escrow.${status}`), () => call(fb, { action: 'withdrawal', id: d.id, status }))))) : [card(t('escrow.none'))]));
}
