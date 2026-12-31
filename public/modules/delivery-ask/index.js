// «هل وصلك طلبك؟» فوق مشترياتي للطلبات اللي اتشحنت.
import { el } from '../../core/dom.js';
import { words } from '../../core/i18n.js';

async function render({ t }, fb, uid) {
  const { collection, query, where, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'orders'), where('buyerId', '==', uid), where('status', '==', 'delivered')))).docs;
  return found.length ? el('div', { className: 'card' }, el('strong', { textContent: t('delivery-ask.title') }), ...found.slice(0, 3).map((d) => el('p', {}, `${d.data().title} `,
    el('a', { className: 'btn', href: `#/order?id=${d.id}`, textContent: t('delivery-ask.yes') }), ' ', el('a', { href: `#/complaints?order=${d.id}`, textContent: t('delivery-ask.no') })))) : null;
}

export default {
  id: 'delivery-ask',
  requires: ['orders'],
  slots: { 'orders:notice': [{ render }] },
  strings: words({ title: ['هل وصلك طلبك؟', 'Did your order arrive?'], yes: ['وصل، أكد الاستلام', 'Yes, confirm'], no: ['لسه ما وصلش', 'Not yet'] }),
};
