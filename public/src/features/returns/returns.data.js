// المرتجعات: فتح، وتغيير حالة، وإلغاء العمولة
import { getFirebase } from '../../shared/firebase.js';
import { notify } from '../notifications/notifications.js';

export async function openReturn(order, data) {
  const { db, dbSdk: s } = await getFirebase();
  const batch = s.writeBatch(db);
  batch.set(s.doc(db, 'returns', order.id), { ...data, orderId: order.id, customerId: order.customerId,
    storeId: order.storeId, partName: order.name, status: 'negotiating', openedAt: Date.now() });
  batch.update(s.doc(db, 'orders', order.id), { status: 'issue' });
  await batch.commit();
  await notify(order.storeId, order.id, `طلب مرتجع: ${order.name}`);
}

export async function setReturn(order, status) {
  const { db, dbSdk: s, auth } = await getFirebase();
  const batch = s.writeBatch(db);
  batch.update(s.doc(db, 'returns', order.id), { status });
  const returned = status === 'agreed' || status === 'approved';
  if (returned || status === 'withdrawn' || status === 'denied') {
    batch.update(s.doc(db, 'orders', order.id), { status: returned ? 'returned' : 'resolved' });
  }
  if (returned && order.commission) {
    batch.update(s.doc(db, 'stores', order.storeId), { owed: s.increment(-order.commission), lastOrderId: order.id });
  }
  await batch.commit();
  for (const to of [order.customerId, order.storeId].filter((id) => id !== auth.currentUser.uid)) {
    await notify(to, order.id, `تحديث على مرتجع: ${order.name}`);
  }
}
