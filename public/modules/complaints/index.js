// الشكاوى: العميل أو التاجر يقدّم، محادثة مع الإدارة، وحالات واضحة.
import { el, page, card, field, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { words } from '../../core/i18n.js';
import { textForm, choice } from '../../core/textform.js';

const TYPES = ['order', 'notReceived', 'return', 'product', 'seller', 'buyer', 'payment', 'other'];
const reload = () => dispatchEvent(new HashChangeEvent('hashchange'));
async function server(fb, path, body) {
  const res = await fetch(path, { method: 'POST', body: JSON.stringify(body), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(path);
}
const tell = (fb, id) => server(fb, '/api/notify', { complaintId: id }).catch((error) => console.error(error));

// حكم الأدمن في شكوى على طلب: الأونلاين بيحرك فلوس الضمان، والاستلام بيلغي العمولة.
async function judge(ctx, fb, d, verdict) {
  const { doc, getDoc, writeBatch, increment } = fb.store;
  const c = d.data();
  const order = (await getDoc(doc(fb.db, 'orders', c.orderId))).data();
  if (order.payment === 'online') await server(fb, '/api/escrow', { action: 'resolve', id: c.orderId, verdict });
  const batch = writeBatch(fb.db);
  batch.update(doc(fb.db, 'complaints', d.id), { status: 'resolved', verdict });
  batch.set(doc(fb.db, 'strikes', verdict === 'paySeller' ? order.buyerId : order.sellerId), { count: increment(1) }, { merge: true });
  if (order.payment !== 'online' && verdict !== 'paySeller') for (const hook of ctx.slot('refund:apply')) await hook.reverse(fb, batch, c.orderId);
  await batch.commit();
  await tell(fb, d.id);
}

async function proof(fb, query, options = {}) {
  const res = await fetch(`/api/proof${query}`, { ...options, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error('proof');
  return res;
}

// بطاقة شكوى بمحادثتها. الصور يشوفها صاحبها والإدارة بس.
async function box(ctx, fb, uid, d, admin) {
  const { t } = ctx;
  const c = d.data();
  const { collection, getDocs, addDoc, updateDoc, serverTimestamp, doc } = fb.store;
  const messages = collection(fb.db, 'complaints', d.id, 'messages');
  const list = (await getDocs(messages)).docs.map((m) => m.data()).sort((a, b) => a.createdAt?.seconds - b.createdAt?.seconds);
  const who = (id) => t(id === c.uid ? 'complaints.complainant' : id === c.againstId ? 'complaints.other' : 'complaints.staff');
  const set = (status) => choice(t, t(`complaints.do_${status}`), () => async () => { await updateDoc(doc(fb.db, 'complaints', d.id), { status }); await tell(fb, d.id); });
  const images = el('div', {});
  if (c.images.length && (admin || c.uid === uid)) images.append(el('button', { type: 'button', textContent: `${t('complaints.images')} (${c.images.length})`, onclick: async () => {
    images.replaceChildren(...await Promise.all(c.images.map(async (k) => el('img', { className: 'proof', alt: '', src: URL.createObjectURL(await (await proof(fb, `?key=${k}`)).blob()) }))));
  } }));
  return el('details', { className: 'card' }, el('summary', { textContent: `${t(`complaints.${c.type}`)} · ${t(`complaints.${c.status}`)}` }),
    c.orderId ? el('a', { href: `#/order?id=${c.orderId}`, textContent: t('complaints.viewOrder') }) : null,
    el('p', { textContent: c.text }), images, ...list.map((m) => el('p', { textContent: `${who(m.uid)}: ${m.text}` })),
    c.status === 'closed' ? null : textForm(t, t('complaints.reply'), t('complaints.send'), async (text) => { await addDoc(messages, { uid, text, createdAt: serverTimestamp() }); await tell(fb, d.id); reload(); }),
    c.verdict ? el('p', { textContent: t(`complaints.${c.verdict}`) }) : null,
    ...(admin && c.orderId && !c.verdict ? ['refund', 'refundLessShipping', 'paySeller'].map((v) => choice(t, t(`complaints.${v}`), () => judge(ctx, fb, d, v))) : []),
    ...(admin ? ['in_review', 'resolved', 'closed'].filter((s) => s !== c.status).map(set) : c.uid === uid && c.status !== 'closed' ? [set('closed')] : []));
}

async function view(ctx) {
  const { t } = ctx;
  const head = (...content) => page(t('complaints.title'), t('complaints.intro'), ...content);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return head(el('a', { className: 'btn', href: '#/login', textContent: t('complaints.login') }));
  const { collection, query, where, getDocs, getDoc, doc, setDoc, serverTimestamp } = fb.store;
  const orderId = param('order') ?? '';
  const order = orderId ? (await getDoc(doc(fb.db, 'orders', orderId))).data() : null;
  const type = el('select', {}, ...TYPES.map((v) => el('option', { value: v, textContent: t(`complaints.${v}`) })));
  if (order) type.value = 'order';
  const text = el('textarea', { required: true, minLength: 10, maxLength: 2000, rows: 4 });
  const files = el('input', { type: 'file', multiple: true, accept: 'image/jpeg,image/png' });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn', textContent: t('complaints.submit') });
  const form = el('form', { className: 'card stack' }, order ? el('p', { textContent: `${t('complaints.onOrder')} ${order.title}` }) : null,
    field(t('complaints.type'), type), field(t('complaints.text'), text), field(t('complaints.images'), files), button, note);
  form.onsubmit = async (e) => {
    e.preventDefault(); button.disabled = true;
    try {
      const images = await Promise.all([...files.files].slice(0, 3).map(async (f) => (await (await proof(fb, '', { method: 'POST', body: f })).json()).key));
      const ref = order ? doc(fb.db, 'complaints', `${orderId}_${user.uid}`) : doc(collection(fb.db, 'complaints'));
      await setDoc(ref, { uid: user.uid, againstId: order ? (order.buyerId === user.uid ? order.sellerId : order.buyerId) : '', orderId: order ? orderId : '', type: type.value, text: text.value.trim(), images, status: 'open', createdAt: serverTimestamp() });
      await tell(fb, ref.id);
      location.hash = '#/complaints'; reload();
    } catch (error) { console.error(error); note.textContent = t('complaints.error'); button.disabled = false; }
  };
  const col = collection(fb.db, 'complaints');
  const [mine, about] = await Promise.all(['uid', 'againstId'].map(async (k) => (await getDocs(query(col, where(k, '==', user.uid)))).docs));
  const show = async (docs) => (docs.length ? Promise.all(docs.map((d) => box(ctx, fb, user.uid, d))) : [card(t('complaints.none'))]);
  return head(form, el('h2', { textContent: t('complaints.mine') }), ...await show(mine), el('h2', { textContent: t('complaints.about') }), ...await show(about));
}

async function adminTab(ctx, fb) {
  const { t } = ctx;
  const { query, collection, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'complaints'), where('status', 'in', ['open', 'in_review', 'resolved'])))).docs;
  const uid = fb.authInstance.currentUser.uid;
  return found.length ? el('div', {}, ...await Promise.all(found.map((d) => box(ctx, fb, uid, d, true)))) : card(t('complaints.none'));
}

async function storeTab(ctx, fb, uid) {
  const { collection, query, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'complaints'), where('againstId', '==', uid)))).docs;
  return found.length ? el('div', {}, ...await Promise.all(found.map((d) => box(ctx, fb, uid, d)))) : card(ctx.t('complaints.none'));
}

const onOrder = ({ t }, fb, id, order, role) => (role ? el('a', { href: `#/complaints?order=${id}`, textContent: t('complaints.onThis') }) : null);

export default {
  id: 'complaints',
  requires: ['auth'],
  routes: { '/complaints': view },
  slots: { 'store:manage': [{ order: 35, label: 'complaints.title', render: storeTab }], 'account:menu': [{ order: 40, path: '/complaints', label: 'complaints.title' }], 'order:sections': [{ render: onOrder }], footer: [{ order: 11, path: '/complaints', label: 'complaints.title' }], 'admin:tabs': [{ order: 19, label: 'complaints.title', render: adminTab }] },
  strings: words({ title: ['الشكاوى', 'Complaints'], intro: ['قدّم شكوى وتابعها مع الإدارة.', 'File and follow complaints.'], login: ['ادخل لحسابك', 'Log in'], type: ['نوع الشكوى', 'Type'], order: ['طلب', 'Order'], notReceived: ['لم يصلني الطلب', 'Not received'], refund: ['استرداد كامل', 'Full refund'], refundLessShipping: ['استرداد ناقص الشحن', 'Refund minus shipping'], paySeller: ['لصالح التاجر', 'For seller'], return: ['مرتجع', 'Return'], product: ['منتج', 'Product'], seller: ['تاجر', 'Seller'], buyer: ['عميل', 'Buyer'], payment: ['دفع', 'Payment'], other: ['أخرى / الطرف التاني', 'Other party'], text: ['التفاصيل', 'Details'], images: ['صور (حتى 3)', 'Photos (max 3)'], submit: ['ابعت الشكوى', 'Submit'], error: ['ما اتبعتتش. لو قدمت شكوى على الطلب ده قبل كده، كمّل فيها.', 'Not sent. You may already have one for this order.'], onOrder: ['شكوى على طلب:', 'About order:'], onThis: ['قدّم شكوى على الطلب', 'File a complaint'], viewOrder: ['عرض الطلب', 'View order'], mine: ['شكاويك', 'Yours'], about: ['شكاوى عليك', 'About you'], complainant: ['صاحب الشكوى', 'Complainant'], staff: ['الإدارة', 'Admin'], open: ['جديدة', 'Open'], in_review: ['تحت المراجعة', 'In review'], resolved: ['اتحلت', 'Resolved'], closed: ['مقفولة', 'Closed'], reply: ['ردك', 'Reply'], send: ['ابعت', 'Send'], do_in_review: ['بدء المراجعة', 'Review'], do_resolved: ['تم الحل', 'Resolve'], do_closed: ['إغلاق', 'Close'], none: ['مفيش شكاوى.', 'None.'] }),
};
