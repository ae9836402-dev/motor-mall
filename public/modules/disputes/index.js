import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

async function proof(fb, query, options = {}) {
  const res = await fetch(`/api/proof${query}`, { ...options, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`proof ${res.status}`);
  return res;
}

function gallery(t, fb, keys = []) {
  const box = el('div', {});
  if (!keys.length) return box;
  box.append(el('button', { type: 'button', textContent: `${t('disputes.images')} (${keys.length})`, onclick: async () => {
    try { box.replaceChildren(...await Promise.all(keys.map(async (k) => el('img', { className: 'proof', alt: t('disputes.images'), src: URL.createObjectURL(await (await proof(fb, `?key=${k}`)).blob()) })))); }
    catch (error) { console.error(error); box.textContent = t('failed'); }
  } }));
  return box;
}

async function onOrder({ t }, fb, id, order, role) {
  const ref = fb.store.doc(fb.db, 'disputes', id);
  const saved = (await fb.store.getDoc(ref)).data();
  if (!saved) {
    if (role !== 'buyer' || !['delivered', 'completed'].includes(order.status)) return null;
    const files = el('input', { type: 'file', accept: 'image/jpeg,image/png', multiple: true, 'aria-label': t('disputes.images') });
    const open = async (text) => {
      const images = await Promise.all([...files.files].slice(0, 3).map(async (file) => (await (await proof(fb, '', { method: 'POST', body: file })).json()).key));
      await fb.store.setDoc(ref, { buyerId: order.buyerId, sellerId: order.sellerId, title: order.title, text, images, reply: '', verdict: '', createdAt: fb.store.serverTimestamp() });
    };
    return el('div', {}, order.status === 'delivered' ? choice(t, t('disputes.notReceived'), () => open(t('disputes.notReceived'))) : null,
      el('label', {}, t('disputes.images'), files), textForm(t, t('disputes.text'), t('disputes.open'), open));
  }
  return el('div', { className: 'card' }, el('strong', { textContent: t('disputes.title') }), el('p', { textContent: saved.text }),
    saved.reply ? el('p', { textContent: `${t('disputes.seller')} ${saved.reply}` }) : null,
    el('p', { textContent: saved.verdict ? t(`disputes.${saved.verdict}`) : t('disputes.waiting') }),
    role === 'seller' && !saved.reply && !saved.verdict ? textForm(t, t('disputes.reply'), t('disputes.send'), (reply) => fb.store.updateDoc(ref, { reply })) : null);
}

async function adminTab(ctx, fb) {
  const { t } = ctx;
  const { query, collection, where, getDocs, writeBatch, doc, increment } = fb.store;
  const decide = async (d, verdict) => {
    const loser = verdict === 'paySeller' ? d.data().buyerId : d.data().sellerId;
    const batch = writeBatch(fb.db);
    batch.update(d.ref, { verdict });
    batch.set(doc(fb.db, 'strikes', loser), { count: increment(1) }, { merge: true });
    if (verdict !== 'paySeller') for (const hook of ctx.slot('refund:apply')) await hook.reverse(fb, batch, d.id);
    return batch.commit();
  };
  const found = (await getDocs(query(collection(fb.db, 'disputes'), where('verdict', '==', '')))).docs;
  return found.length ? el('div', {}, ...found.map((d) => el('div', { className: 'card' },
    el('a', { href: `#/order?id=${d.id}`, textContent: d.data().title }), el('p', { textContent: d.data().text }), el('p', { textContent: d.data().reply }), gallery(t, fb, d.data().images),
    ...['refund', 'refundLessShipping', 'paySeller'].map((verdict) => choice(t, t(`disputes.${verdict}`), () => decide(d, verdict)))))) : card(t('disputes.none'));
}

export default {
  id: 'disputes',
  requires: ['orders'],
  slots: { 'order:sections': [{ render: onOrder }], 'admin:tabs': [{ order: 21, label: 'disputes.title', render: adminTab }] },
  strings: words({ title: ['النزاعات', 'Disputes'], text: ['اشرح المشكلة', 'Describe the problem'], open: ['بلّغ عن مشكلة', 'Report a problem'], reply: ['ردك (مرة واحدة خلال 48 ساعة)', 'Your reply (once, within 48h)'], send: ['ابعت الرد', 'Send reply'], seller: ['رد البائع:', 'Seller:'], waiting: ['تحت المراجعة', 'Under review'], images: ['صور الإثبات (حتى 3، تراها الإدارة)', 'Evidence (max 3, admin only)'], notReceived: ['لم يصلني الطلب', 'I did not receive it'], refund: ['استرداد كامل', 'Full refund'], refundLessShipping: ['استرداد ناقص الشحن', 'Refund minus shipping'], paySeller: ['لصالح البائع', 'In favour of seller'], none: ['مفيش نزاعات.', 'No disputes.'] }),
};
