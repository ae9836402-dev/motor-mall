import { el, field } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { getFirebase } from '../../core/firebase.js';

async function onPart({ t }, partId) {
  const fb = await getFirebase();
  const { query, collection, where, limit, getDocs } = fb.store;
  const all = (await getDocs(query(collection(fb.db, 'reviews'), where('partId', '==', partId), limit(100)))).docs.map((d) => d.data());
  if (!all.length) return el('p', { textContent: t('reviews.none') });
  const average = (all.reduce((s, r) => s + r.stars, 0) / all.length).toFixed(1);
  return el('section', {}, el('h2', { textContent: `${t('reviews.title')} ${average} / 5` }), ...all.map((r) => el('p', { className: 'card', textContent: `${'★'.repeat(r.stars)} ${r.text}` })));
}

async function onOrder({ t }, fb, orderId, order, role) {
  if (role !== 'buyer' || order.status !== 'completed') return null;
  const ref = fb.store.doc(fb.db, 'reviews', orderId);
  if ((await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'reviews'), fb.store.where('orderId', '==', orderId)))).size) return el('p', { textContent: t('reviews.thanks') });
  const stars = el('select', {}, ...[5, 4, 3, 2, 1].map((n) => el('option', { value: n, textContent: '★'.repeat(n) })));
  const text = el('textarea', { maxLength: 500 });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, field(t('reviews.stars'), stars), field(t('reviews.comment'), text), el('button', { type: 'submit', textContent: t('reviews.send') }), note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try { await fb.store.setDoc(ref, { orderId, partId: order.partId, stars: Number(stars.value), text: text.value.trim() }); form.replaceWith(el('p', { textContent: t('reviews.thanks') })); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  });
  return form;
}

export default {
  id: 'reviews',
  slots: { 'part:sections': [{ render: onPart }], 'order:sections': [{ render: onOrder }] },
  strings: words({ title: ['التقييمات', 'Reviews'], none: ['لسه مفيش تقييمات.', 'No reviews yet.'], stars: ['تقييمك', 'Rating'], comment: ['رأيك', 'Comment'], send: ['ابعت التقييم', 'Send review'], thanks: ['شكرًا على تقييمك.', 'Thanks for your review.'] }),
};
