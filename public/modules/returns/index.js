import { touch } from '../../core/catalog.js';
import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

const TYPES = ['damaged', 'different', 'mismatch', 'unfit', 'dislike'];
async function call(fb, query, options = {}) {
  const res = await fetch(`/api/proof${query}`, { ...options, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`proof ${res.status}`);
  return res;
}
function photos(t, fb, id, keys = []) {
  const box = el('div', {});
  if (keys.length) box.append(el('button', { type: 'button', textContent: `${t('returns.photos')} (${keys.length})`, onclick: async () => {
    try { box.replaceChildren(...await Promise.all(keys.map(async (k) => el('img', { className: 'proof', alt: t('returns.photos'), src: URL.createObjectURL(await (await call(fb, `?key=${k}&ret=${id}`)).blob()) })))); }
    catch (error) { console.error(error); box.textContent = t('failed'); }
  } }));
  return box;
}
function ask(t, fb, ref, order) {
  const type = el('select', { required: true, 'aria-label': t('returns.kind') }, el('option', { value: '', textContent: t('returns.kind') }), ...TYPES.map((v) => el('option', { value: v, textContent: t(`returns.${v}`) })));
  const reason = el('textarea', { required: true, maxLength: 1000, rows: 3, placeholder: t('returns.reason'), 'aria-label': t('returns.reason') });
  const files = el('input', { type: 'file', required: true, multiple: true, accept: 'image/jpeg,image/png', 'aria-label': t('returns.photos') });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', textContent: t('returns.ask') });
  const form = el('form', { className: 'card stack' }, type, reason, el('label', {}, t('returns.photos'), files), button, note);
  form.onsubmit = async (e) => {
    e.preventDefault();
    if (files.files.length < 1 || files.files.length > 3) return void (note.textContent = t('returns.count'));
    button.disabled = true;
    try {
      const images = await Promise.all([...files.files].map(async (f) => (await (await call(fb, '', { method: 'POST', body: f })).json()).key));
      await fb.store.setDoc(ref, { buyerId: order.buyerId, sellerId: order.sellerId, title: order.title, type: type.value, reason: reason.value.trim(), images, status: 'requested' });
      await fetch('/api/notify', { method: 'POST', headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` }, body: JSON.stringify({ returnId: ref.id }) }).catch((error) => console.error(error));
      dispatchEvent(new HashChangeEvent('hashchange'));
    } catch (error) { console.error(error); note.textContent = t('failed'); button.disabled = false; }
  };
  return form;
}

async function onOrder({ t }, fb, id, order, role) {
  const ref = fb.store.doc(fb.db, 'returns', id);
  // مستند غير موجود: الاستعلام بالمعرف أوضح من القراءة المباشرة مع القواعد.
  const saved = (await fb.store.getDoc(ref)).data();
  if (!saved) {
    if (role !== 'buyer' || order.status !== 'completed') return null;
    const until = (order.completedAt?.seconds ?? 0) * 1000 + (order.returnDays ?? 14) * 864e5;
    if (Date.now() > until) return el('p', { textContent: t('returns.expired') });
    return ask(t, fb, ref, order);
  }
  const set = (status) => choice(t, t(`returns.do_${status}`), () => fb.store.updateDoc(ref, { status }));
  return el('div', { className: 'card' }, el('strong', { textContent: `${t('returns.title')}: ${t(`returns.${saved.status}`)}` }), el('p', { textContent: saved.type ? t(`returns.${saved.type}`) : '' }), el('p', { textContent: saved.reason }), photos(t, fb, id, saved.images),
    saved.sellerNote ? el('p', { textContent: saved.sellerNote }) : null,
    ...(role === 'seller' && saved.status === 'requested' ? [set('approved'), textForm(t, t('returns.why'), t('returns.do_rejected'), (sellerNote) => fb.store.updateDoc(ref, { status: 'rejected', sellerNote }))] : []),
    role === 'seller' && saved.status === 'refunded' && !saved.restocked ? choice(t, t('returns.restock'), async () => {
      const batch = fb.store.writeBatch(fb.db);
      batch.update(fb.store.doc(fb.db, 'parts', order.partId), { stock: fb.store.increment(order.qty) });
      batch.update(ref, { restocked: true });
      await batch.commit();
      await touch(fb, { id: order.partId });
    }) : null,
    role === 'buyer' && saved.status === 'rejected' ? el('a', { className: 'btn', href: `#/complaints?order=${id}`, textContent: t('returns.escalate') }) : null);
}

async function adminTab(ctx, fb) {
  const { t } = ctx;
  const refund = async (d) => {
    const order = (await fb.store.getDoc(fb.store.doc(fb.db, 'orders', d.id))).data();
    if (order?.payment === 'online') {
      const res = await fetch('/api/escrow', { method: 'POST', body: JSON.stringify({ action: 'returnDone', id: d.id }), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
      if (!res.ok) throw new Error('refund');
      return;
    }
    const batch = fb.store.writeBatch(fb.db);
    batch.update(d.ref, { status: 'refunded' });
    for (const hook of ctx.slot('refund:apply')) await hook.reverse(fb, batch, d.id);
    return batch.commit();
  };
  const { query, collection, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'returns'), where('status', '==', 'approved')))).docs;
  return found.length ? el('div', {}, ...found.map((d) => el('div', { className: 'card' },
    el('a', { href: `#/order?id=${d.id}`, textContent: `${d.data().title}: ${d.data().reason}` }),
    photos(t, fb, d.id, d.data().images), choice(t, t('returns.do_refunded'), () => refund(d))))) : card(t('returns.none'));
}

async function sellerTab({ t, storeId }, fb, uid) {
  const { query, collection, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'returns'), where('sellerId', '==', uid)))).docs;
  if (storeId) {
    const ids = new Set((await getDocs(query(collection(fb.db, 'orders'), where('sellerId', '==', uid)))).docs.filter((d) => d.data().storeId === storeId).map((d) => d.id));
    found.splice(0, found.length, ...found.filter((d) => ids.has(d.id)));
  }
  return found.length ? el('div', {}, ...found.map((d) => el('a', { className: 'card', href: `#/order?id=${d.id}`, textContent: `${d.data().title} · ${t(`returns.${d.data().status}`)}` }))) : card(t('returns.none'));
}

export default {
  id: 'returns',
  requires: ['orders'],
  slots: { 'store:manage': [{ order: 30, label: 'returns.title', render: sellerTab }], 'order:sections': [{ render: onOrder }], 'admin:tabs': [{ order: 20, label: 'returns.title', render: adminTab }] },
  strings: words({ photos: ['صور المنتج (من 1 لـ3)', 'Photos (1 to 3)'], count: ['ارفع من صورة لـ3 صور.', 'Upload 1 to 3 photos.'], kind: ['نوع المشكلة', 'Problem type'], damaged: ['وصل تالف أو مكسور', 'Damaged'], different: ['منتج مختلف', 'Wrong item'], mismatch: ['غير مطابق للوصف', 'Not as described'], unfit: ['مش مناسب لعربيتي', 'Does not fit my car'], dislike: ['وصل ومعجبنيش', 'Changed my mind'], expired: ['مدة المرتجع انتهت أو المنتج بدون مرتجع.', 'Return window closed.'], restock: ['رجّع الكمية للمخزون (لو القطعة سليمة)', 'Return to stock (if undamaged)'], why: ['سبب الرفض', 'Reason for rejecting'], escalate: ['صعّد كشكوى للإدارة', 'Escalate to admin'], title: ['المرتجعات', 'Returns'], reason: ['سبب الإرجاع', 'Return reason'], ask: ['اطلب إرجاع', 'Request return'], requested: ['في انتظار التاجر', 'Waiting for seller'], approved: ['وافق التاجر، مع الإدارة للاسترداد', 'Approved, awaiting refund'], rejected: ['التاجر رفض', 'Rejected'], refunded: ['تم الاسترداد', 'Refunded'], do_approved: ['موافقة', 'Approve'], do_rejected: ['رفض', 'Reject'], do_refunded: ['تم رد المبلغ', 'Mark refunded'], none: ['مفيش مرتجعات.', 'No returns.'] }),
};
