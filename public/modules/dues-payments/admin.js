import { el, field, card } from '../../core/dom.js';
import { imageUrl, release } from './api.js';
import { methods } from './seller.js';

export async function admin({ t }, fb) {
  const { doc, getDoc, setDoc, collection, query, where, getDocs, runTransaction, increment } = fb.store;
  const info = (await getDoc(doc(fb.db, 'settings', 'payMethods'))).data() ?? {};
  const settings = (await getDoc(doc(fb.db, 'settings', 'app'))).data() ?? {};
  const inputs = methods.map((m) => el('input', { name: m, value: info[m] ?? '', maxLength: 100 }));
  const saved = el('span', {});
  const config = el('div', { className: 'card stack' }, ...inputs.map((i) => field(t(`dues-payments.${i.name}`), i)),
    el('button', { type: 'button', textContent: t('dues-payments.save'), onclick: async () => {
      try { await setDoc(doc(fb.db, 'settings', 'payMethods'), Object.fromEntries(inputs.map((i) => [i.name, i.value.trim()]))); saved.textContent = t('dues-payments.saved'); }
      catch (error) { console.error(error); saved.textContent = t('failed'); }
    } }), saved);
  const pending = (await getDocs(query(collection(fb.db, 'duesProofs'), where('status', '==', 'pending')))).docs;
  const rows = pending.map((item) => {
    const p = item.data();
    const image = el('div', {});
    const reason = el('input', { placeholder: t('dues-payments.reason'), maxLength: 200 });
    const row = el('div', { className: 'card stack' }, el('strong', { textContent: `${p.uid} · ${p.amount} · ${t(`dues-payments.${p.method}`)}` }));
    // المراجعة داخل معاملة: الإثبات لا يُحسب مرتين.
    const decide = async (status) => {
      if (status === 'rejected' && !reason.value.trim()) return reason.focus();
      try {
        await runTransaction(fb.db, async (tx) => {
          const fresh = (await tx.get(item.ref)).data();
          if (fresh.status !== 'pending') throw new Error('done');
          const subRef = doc(fb.db, 'subscriptions', p.uid);
          const until = settings.subscriptionMode ? (await tx.get(subRef)).data()?.until ?? 0 : 0;
          tx.update(item.ref, { status, reason: reason.value.trim() });
          if (status !== 'approved') return;
          if (settings.subscriptionMode) tx.set(subRef, { until: Math.max(until, Date.now()) + (settings.subscriptionDays ?? 30) * 864e5 });
          else tx.set(doc(fb.db, 'dues', p.uid), { balance: increment(-Math.round(p.amount * 100)) }, { merge: true });
        });
        if (status === 'approved') await release(fb, p.uid);
        row.remove();
      } catch (error) { console.error(error); image.textContent = t('failed'); }
    };
    const button = (key, run) => el('button', { type: 'button', textContent: t(`dues-payments.${key}`), onclick: run });
    row.append(button('show', async () => {
      try { image.replaceChildren(el('img', { className: 'proof', alt: t('dues-payments.proof'), src: await imageUrl(fb, p.key) })); }
      catch (error) { console.error(error); image.textContent = t('failed'); }
    }), image, reason, button('approve', () => decide('approved')), button('reject', () => decide('rejected')));
    return row;
  });
  return el('div', {}, config, ...(rows.length ? rows : [card(t('dues-payments.none'))]));
}
