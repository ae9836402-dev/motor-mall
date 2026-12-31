import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { feeOf, isFree } from './logic.js';
import { status, release } from './status.js';

const doc = (fb, ...path) => fb.store.doc(fb.db, ...path);
const config = async (fb) => ({ commissionOn: true, commissionPercent: 5, duesLimitOn: true, duesLimit: 100, ...(await fb.store.getDoc(doc(fb, 'settings', 'app'))).data() });

async function apply(fb, batch, orderId, order) {
  const s = await config(fb);
  if (s.subscriptionMode || !s.commissionOn || isFree(s) || order.fee !== undefined) return {};
  const ref = doc(fb, 'dues', order.sellerId);
  const balance = (await fb.store.getDoc(ref)).data()?.balance ?? 0;
  const fee = feeOf(order.total, s, (await fb.store.getDoc(doc(fb, 'rates', order.sellerId))).data()?.percent);
  batch.set(ref, { balance: balance + fee, lastOrder: orderId });
  return { fee };
}

// عند رد المبلغ للعميل (حسب إعداد الأدمن)، مرة واحدة لكل طلب.
async function reverse(fb, batch, orderId) {
  const s = await config(fb);
  const order = (await fb.store.getDoc(doc(fb, 'orders', orderId))).data();
  if (s.refundCancelsCommission === false || !order?.fee || order.feeReversed) return;
  batch.set(doc(fb, 'dues', order.sellerId), { balance: fb.store.increment(-order.fee) }, { merge: true });
  batch.update(doc(fb, 'orders', orderId), { feeReversed: true });
}

async function notice(ctx, fb, uid) {
  const box = (await fb.store.getDoc(doc(fb, 'held', uid))).data();
  return box?.count ? status(ctx, fb, uid) : null;
}

async function subscriptions({ t }, fb) {
  const { query, collection, where, getDocs, setDoc } = fb.store;
  const s = { subscriptionDays: 30, ...(await fb.store.getDoc(doc(fb, 'settings', 'app'))).data() };
  if (!s.subscriptionMode) return card(t('dues.modeCommission'));
  const sellers = (await getDocs(query(collection(fb.db, 'kyc'), where('status', 'in', ['pending', 'approved'])))).docs;
  return el('div', {}, ...await Promise.all(sellers.map(async (seller) => {
    let until = (await fb.store.getDoc(doc(fb, 'subscriptions', seller.id))).data()?.until;
    const text = el('span', {});
    const draw = () => { text.textContent = `${seller.data().fullName}: ${until === undefined ? t('dues.notStarted') : until > Date.now() ? new Date(until).toLocaleDateString() : t('dues.expired')}`; };
    draw();
    const button = el('button', { type: 'button', textContent: t('dues.renew'), onclick: async () => {
      button.disabled = true;
      try {
        until = Math.max(until ?? 0, Date.now()) + s.subscriptionDays * 864e5;
        await setDoc(doc(fb, 'subscriptions', seller.id), { until });
        await release(fb, seller.id);
        draw();
      } catch (error) { console.error(error); text.textContent = t('failed'); }
      button.disabled = false;
    } });
    return el('div', { className: 'card filters' }, text, button);
  })));
}

async function rates({ t }, fb) {
  const { collection, getDocs, setDoc, deleteDoc } = fb.store;
  const uid = el('input', { placeholder: t('dues.sellerId') });
  const percent = el('input', { type: 'number', min: '0', max: '100', step: 'any', placeholder: '%' });
  const rows = (await getDocs(collection(fb.db, 'rates'))).docs.map((d) => el('div', { className: 'card filters' }, el('span', { textContent: `${d.id}: ${d.data().percent}%` }),
    el('button', { type: 'button', textContent: '×', 'aria-label': t('dues.remove'), onclick: (e) => deleteDoc(d.ref).then(() => e.target.parentNode.remove()).catch((x) => console.error(x)) })));
  const save = el('button', { type: 'button', textContent: t('dues.saveRate'), onclick: () => {
    if (uid.value.trim() && percent.value !== '') setDoc(doc(fb, 'rates', uid.value.trim()), { percent: Number(percent.value) }).then(() => dispatchEvent(new HashChangeEvent('hashchange'))).catch((x) => console.error(x));
  } });
  return el('div', {}, el('div', { className: 'card filters' }, uid, percent, save), ...rows);
}

async function adminTab({ t }, fb) {
  const found = (await fb.store.getDocs(fb.store.collection(fb.db, 'dues'))).docs.filter((d) => d.data().balance > 0);
  if (!found.length) return card(t('dues.none'));
  return el('div', {}, ...found.map((item) => {
    const amount = el('input', { type: 'number', min: '0.01', step: '0.01', value: item.data().balance / 100 });
    const note = el('span', {});
    const button = el('button', { type: 'button', textContent: t('dues.record'), onclick: async () => {
      const paid = Math.round(Number(amount.value) * 100);
      if (!(paid > 0)) return;
      button.disabled = true;
      try { await fb.store.updateDoc(item.ref, { balance: fb.store.increment(-paid) }); await release(fb, item.id); note.textContent = t('dues.done'); }
      catch (error) { console.error(error); note.textContent = t('failed'); button.disabled = false; }
    } });
    return el('div', { className: 'card filters' }, el('span', { textContent: `${item.id}: ${item.data().balance / 100}` }), amount, button, note);
  }));
}

export default {
  id: 'dues',
  requires: ['orders', 'stores'],
  slots: {
    'order:shipping': [{ apply }],
    'refund:apply': [{ reverse }],
    'store:manage': [{ order: 60, label: 'dues.title', render: status }],
    'orders:notice': [{ render: notice }],
    'admin:tabs': [{ order: 15, label: 'dues.title', render: adminTab }, { order: 17, label: 'dues.rates', render: rates }, { order: 16, label: 'dues.subs', render: subscriptions }],
  },
  strings: words({ title: ['المستحقات', 'Dues'], balance: ['مستحقات المنصة (ج.م):', 'Platform dues (EGP):'], daysLeft: ['أيام الاشتراك الباقية:', 'Days left:'], price: ['سعر التجديد:', 'Renewal:'], held: ['رسالة: عندك طلبات محجوزة. سدّد أو جدّد عشان تظهر. العدد:', 'Orders are held until you pay or renew:'], notStarted: ['المعاد لسه مبدأش', 'Not started yet'], rates: ['نسبة خاصة لتاجر', 'Seller rates'], sellerId: ['معرف التاجر', 'Seller ID'], saveRate: ['حفظ', 'Save'], remove: ['حذف', 'Remove'], subs: ['الاشتراكات', 'Subscriptions'], modeCommission: ['النظام الحالي عمولة.', 'Commission mode.'], expired: ['منتهي', 'Expired'], renew: ['سجّل دفع وجدّد', 'Record payment'], ok: ['حسابك شغال.', 'Your account is active.'], blocked: ['الطلبات الجديدة هتتحجز لحد ما تدفع.', 'New orders will be held until you pay.'], none: ['مفيش مستحقات.', 'No dues.'], record: ['سجّل سداد', 'Record payment'], done: ['اتسجل.', 'Recorded.'] }),
};
