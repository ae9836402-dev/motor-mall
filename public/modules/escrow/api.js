import { el, field } from '../../core/dom.js';

export async function call(fb, body) {
  const res = await fetch('/api/escrow', { method: 'POST', body: JSON.stringify(body), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  const out = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(out.error ?? 'server');
  return out;
}
export const config = async (fb) => ({ online: false, cod: true, minWithdrawal: 0, feePercent: 0, autoDays: 7, ...(await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'escrow'))).data() });
export const balance = async (fb, uid) => (await fb.store.getDoc(fb.store.doc(fb.db, 'wallets', uid))).data()?.balance ?? 0;
export const startPay = async (fb, orderIds) => { location.assign((await call(fb, { action: 'pay', orderIds, email: fb.authInstance.currentUser.email })).url); };

export async function wallet({ t }, fb, uid) {
  const { query, collection, where, getDocs } = fb.store;
  const [money, cfg, past, mine] = await Promise.all([balance(fb, uid), config(fb), getDocs(query(collection(fb.db, 'withdrawals'), where('uid', '==', uid))), getDocs(query(collection(fb.db, 'escrow'), where('sellerId', '==', uid)))]);
  const waiting = mine.docs.map((d) => d.data()).filter((x) => x.status === 'waiting').reduce((s, x) => s + x.amount - x.commission, 0);
  const amount = el('input', { type: 'number', min: '1', step: '0.01', required: true });
  const method = el('select', {}, ...['vodafone', 'instapay', 'bank', 'fawry'].map((v) => el('option', { value: v, textContent: t(`escrow.${v}`) })));
  const account = el('input', { required: true, maxLength: 100 });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'stack' }, field(t('escrow.amount'), amount), field(t('escrow.method'), method), field(t('escrow.account'), account),
    el('p', { textContent: `${t('escrow.min')} ${cfg.minWithdrawal} · ${t('escrow.fee')} ${cfg.feePercent}%` }), el('button', { type: 'submit', className: 'btn', textContent: t('escrow.withdraw') }), note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    try { await call(fb, { action: 'withdraw', amount: amount.value, method: method.value, account: account.value }); dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (error) { note.textContent = t(error.message === 'unverified' ? 'escrow.needVerify' : 'failed'); console.error(error); }
  };
  return el('div', { className: 'card' }, el('h2', { textContent: `${t('escrow.balance')} ${money / 100}` }), waiting ? el('p', { textContent: `${t('escrow.waitingSum')} ${waiting / 100}` }) : null, money > 0 ? form : null,
    ...past.docs.map((d) => el('p', { textContent: `${d.data().net / 100} · ${t(`escrow.${d.data().method}`)} · ${t(`escrow.${d.data().status}`)}` })));
}
