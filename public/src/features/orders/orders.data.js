// الطلبات والمحادثة والعمولة
import { getFirebase } from '../../shared/firebase.js';
import { list, save, getOne } from '../../shared/db.js';
import { commissionFor, discountFor, defaults } from '../dues/dues.logic.js';
import { notify } from '../notifications/notifications.js';
import { statusNames } from './orders.logic.js';

export async function createOrder(customerId, partId, part, qty, contact) {
  const { db, dbSdk: s } = await getFirebase();
  const code = (contact.coupon ?? '').toUpperCase();
  const coupon = code ? await getOne('coupons', `${part.storeId}_${code}`) : null;
  const gross = part.price * qty;
  const discount = coupon?.active ? discountFor(gross, coupon.percent) : 0;
  const settings = (await getOne('settings', 'platform')) ?? defaults;
  const store = await getOne('stores', part.storeId);
  const commission = commissionFor(settings, gross - discount, store);
  const ref = s.doc(s.collection(db, 'orders'));
  const batch = s.writeBatch(db);
  batch.set(ref, { customerId, partId, storeId: part.storeId, name: part.name, qty, unitPrice: part.price,
    returnDays: part.returnDays ?? 0, coupon: discount ? code : '', discount, total: gross - discount, commission, paymentMethod: 'direct',
    phone: contact.phone, address: contact.address, status: 'pending', createdAt: Date.now() });
  batch.update(s.doc(db, 'stores', part.storeId), { owed: s.increment(commission), lastOrderId: ref.id });
  await batch.commit();
  await notify(part.storeId, ref.id, `طلب جديد: ${part.name}`);
}

export async function setStatus(order, status) {
  const { db, dbSdk: s, auth } = await getFirebase();
  const batch = s.writeBatch(db);
  batch.update(s.doc(db, 'orders', order.id), ['shipped', 'received'].includes(status) ? { status, [`${status}At`]: Date.now() } : { status });
  if (status === 'accepted') batch.update(s.doc(db, 'parts', order.partId), { stock: s.increment(-order.qty) });
  // الطلب الملغي أو المرفوض ترجع عمولته
  if (['rejected', 'cancelled'].includes(status) && order.commission) {
    batch.update(s.doc(db, 'stores', order.storeId), { owed: s.increment(-order.commission), lastOrderId: order.id });
  }
  await batch.commit();
  const me = auth.currentUser.uid;
  for (const to of [order.customerId, order.storeId].filter((id) => id !== me)) {
    await notify(to, order.id, `${order.name}: ${statusNames[status]}`);
  }
}
export const listMessages = async (orderId) =>
  (await list(`orders/${orderId}/messages`)).sort((a, b) => a.at - b.at);
export const sendMessage = (orderId, from, text) =>
  save(`orders/${orderId}/messages`, { from, text, at: Date.now() });
