// حذف طلب بمحادثته مع نسخة تُسترجع.
import { el, card, field } from '../../core/dom.js';
import { choice } from '../../core/textform.js';
import { sure } from './lists.js';

export async function archive({ t }, fb) {
  const { doc, getDoc, getDocs, collection, writeBatch, serverTimestamp, query, limit } = fb.store;
  const id = el('input', { maxLength: 128 });
  const remove = sure(t, t('admin-manage.archiveOrder'), async () => {
    const ref = doc(fb.db, 'orders', id.value.trim());
    const order = await getDoc(ref);
    if (!order.exists()) throw new Error('missing');
    const messages = (await getDocs(collection(ref, 'messages'))).docs;
    const batch = writeBatch(fb.db);
    batch.set(doc(fb.db, 'orderArchive', order.id), { order: order.data(), messages: messages.map((m) => ({ id: m.id, ...m.data() })), createdAt: serverTimestamp() });
    messages.forEach((m) => batch.delete(m.ref));
    batch.delete(ref);
    await batch.commit();
  });
  const saved = (await getDocs(query(collection(fb.db, 'orderArchive'), limit(100)))).docs;
  const restore = (item) => choice(t, t('admin-manage.restore'), () => {
    const batch = writeBatch(fb.db);
    const ref = doc(fb.db, 'orders', item.id);
    batch.set(ref, item.data().order);
    item.data().messages.forEach(({ id: mid, ...m }) => batch.set(doc(ref, 'messages', mid), m));
    batch.delete(item.ref);
    return batch.commit();
  });
  return el('div', {}, el('div', { className: 'card stack' }, field(t('admin-manage.orderId'), id), remove),
    ...(saved.length ? saved.map((item) => el('div', { className: 'card filters' }, el('span', { textContent: `${item.id} · ${item.data().order.title} · ${item.data().messages.length}` }), restore(item))) : [card(t('admin-manage.none'))]));
}
