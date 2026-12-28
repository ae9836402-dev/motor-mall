// تبويبات التاجر الخاصة بالطلبات.
import { el, card } from '../../core/dom.js';
import * as data from './data.js';

const sold = async (fb, uid, storeId) => (await data.list(fb, fb.store.where('sellerId', '==', uid))).filter((o) => !storeId || o.storeId === storeId);
export async function overview({ t, storeId }, fb, uid) {
  const all = await sold(fb, uid, storeId);
  const count = (s) => all.filter((o) => o.status === s).length;
  const earned = all.filter((o) => o.status === 'completed').reduce((sum, o) => sum + o.total + (o.shippingFee ?? 0), 0);
  return el('div', { className: 'grid' }, ...[['pending', count('pending')], ['accepted', count('accepted')], ['delivered', count('delivered')], ['completed', count('completed')], ['earned', earned]]
    .map(([key, n]) => el('div', { className: 'card' }, el('h2', { textContent: n }), el('p', { textContent: t(`orders.${key}`) }))));
}
export async function incoming({ t, storeId }, fb, uid) {
  const all = await sold(fb, uid, storeId);
  return all.length ? el('div', { className: 'grid' }, ...all.map((o) => el('a', { className: 'card', href: `#/order?id=${o.id}` },
    el('strong', { textContent: o.title }), el('p', { textContent: `${o.qty} × · ${o.total + (o.shippingFee ?? 0)} · ${t(`orders.${o.status}`)}` })))) : card(t('orders.none'));
}
