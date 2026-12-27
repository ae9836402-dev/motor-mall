import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

async function onOrder({ t }, fb, id, order, role) {
  const ref = fb.store.doc(fb.db, 'returns', id);
  // مستند غير موجود: الاستعلام بالمعرف أوضح من القراءة المباشرة مع القواعد.
  const saved = (await fb.store.getDoc(ref)).data();
  if (!saved) {
    if (role !== 'buyer' || order.status !== 'completed') return null;
    return textForm(t, t('returns.reason'), t('returns.ask'), (reason) => fb.store.setDoc(ref,
      { buyerId: order.buyerId, sellerId: order.sellerId, title: order.title, reason, status: 'requested' }));
  }
  const set = (status) => choice(t, t(`returns.do_${status}`), () => fb.store.updateDoc(ref, { status }));
  return el('div', { className: 'card' }, el('strong', { textContent: `${t('returns.title')}: ${t(`returns.${saved.status}`)}` }), el('p', { textContent: saved.reason }),
    ...(role === 'seller' && saved.status === 'requested' ? [set('approved'), set('rejected')] : []));
}

async function adminTab(ctx, fb) {
  const { t } = ctx;
  const refund = async (d) => {
    const batch = fb.store.writeBatch(fb.db);
    batch.update(d.ref, { status: 'refunded' });
    for (const hook of ctx.slot('refund:apply')) await hook.reverse(fb, batch, d.id);
    return batch.commit();
  };
  const { query, collection, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'returns'), where('status', '==', 'approved')))).docs;
  return found.length ? el('div', {}, ...found.map((d) => el('div', { className: 'card' },
    el('a', { href: `#/order?id=${d.id}`, textContent: `${d.data().title}: ${d.data().reason}` }),
    choice(t, t('returns.do_refunded'), () => refund(d))))) : card(t('returns.none'));
}

export default {
  id: 'returns',
  requires: ['orders'],
  slots: { 'order:sections': [{ render: onOrder }], 'admin:tabs': [{ order: 20, label: 'returns.title', render: adminTab }] },
  strings: words({ title: ['المرتجعات', 'Returns'], reason: ['سبب الإرجاع', 'Return reason'], ask: ['اطلب إرجاع', 'Request return'], requested: ['في انتظار التاجر', 'Waiting for seller'], approved: ['وافق التاجر، مع الإدارة للاسترداد', 'Approved, awaiting refund'], rejected: ['التاجر رفض', 'Rejected'], refunded: ['تم الاسترداد', 'Refunded'], do_approved: ['موافقة', 'Approve'], do_rejected: ['رفض', 'Reject'], do_refunded: ['تم رد المبلغ', 'Mark refunded'], none: ['مفيش مرتجعات.', 'No returns.'] }),
};
