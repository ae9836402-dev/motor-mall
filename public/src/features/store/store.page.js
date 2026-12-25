// متجر التاجر: طلب الفتح ثم إدارة القطع
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { crudSection } from '../../shared/crud.js';
import { getOne, save } from '../../shared/db.js';
import { paymentMethods } from '../../config/payments.js';
import { currentUser } from '../auth/auth.data.js';
import { loadCatalog } from '../search/catalog.data.js';
import { partFields } from './part.fields.js';

export async function storePage() {
  const user = await currentUser();
  if (!user) return el('p', { className: 'block', textContent: 'سجل دخول الأول علشان تفتح متجر.' });
  const store = await getOne('stores', user.uid);
  if (!store) {
    const fields = [
      { name: 'name', label: 'اسم المتجر' },
      { name: 'idCard', label: 'صورة البطاقة', type: 'image', secret: true },
      { name: 'payment', label: 'طريقة الدفع', options: paymentMethods.filter((m) => m.enabled) },
    ];
    return buildForm(fields, {}, 'ابعت طلب المتجر', async ({ name, payment, idCard }) => {
      if (!idCard) throw new Error('id-required');
      await save('stores', { name, paymentMethods: [payment], idCard, status: 'pending' }, user.uid);
      location.reload();
    });
  }
  if (store.status !== 'approved') {
    const text = store.status === 'rejected' ? 'طلب المتجر اترفض.' : 'طلبك تحت المراجعة.';
    return el('p', { className: 'block', textContent: text });
  }
  return crudSection({ title: `قطع ${store.name}`, collection: 'parts',
    fields: partFields(await loadCatalog()),
    extra: { storeId: user.uid }, filter: ['storeId', user.uid] });
}
