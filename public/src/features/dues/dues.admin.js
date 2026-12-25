// إعدادات العمولة ومراجعة السداد
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { getOne, list, save } from '../../shared/db.js';
import { getFirebase } from '../../shared/firebase.js';
import { defaults } from './dues.logic.js';

async function approve(p) {
  const { db, dbSdk: s } = await getFirebase();
  const batch = s.writeBatch(db);
  batch.update(s.doc(db, 'stores', p.storeId), { owed: s.increment(-p.amount) });
  batch.update(s.doc(db, 'duePayments', p.id), { status: 'approved' });
  await batch.commit();
  location.reload();
}

export async function duesAdmin() {
  const [settings, payments] = await Promise.all([getOne('settings', 'platform'), list('duePayments', 'status', 'pending')]);
  const fields = [
    { name: 'commissionMode', label: 'نوع العمولة', options: [{ id: 'percent', name: 'نسبة %' }, { id: 'fixed', name: 'مبلغ ثابت' }] },
    { name: 'commissionValue', label: 'قيمة العمولة', type: 'number' },
    { name: 'limit', label: 'حد المستحقات (جنيه)', type: 'number' },
    { name: 'payMethods', label: 'طرق السداد (فوري، فودافون كاش، إنستا باي، بنك)', optional: true },
    { name: 'returnWindowDays', label: 'مهلة المرتجع (يوم)', type: 'number' },
    { name: 'negotiationDays', label: 'مدة التفاوض قبل الشكوى (يوم)', type: 'number' },
    { name: 'freeUntil', label: 'بدون عمولة لحد يوم', type: 'date', optional: true },
  ];
  const stores = await list('stores', 'status', 'approved');
  const special = buildForm([{ name: 'storeId', label: 'تاجر بنسبة خاصة', options: stores }, fields[0], fields[1],
    { name: 'limitOverride', label: 'حد مستحقاته', type: 'number' }], {}, 'احفظ للتاجر ده',
    ({ storeId, ...data }) => save('stores', data, storeId));
  return el('section', { className: 'block' },
    el('h2', { textContent: 'العمولة (احفظها قبل أول طلب)' }),
    buildForm(fields, settings ?? defaults, 'احفظ', (data) => save('settings', { ...data,
      freeUntilMs: data.freeUntil ? new Date(`${data.freeUntil}T23:59:59`).getTime() : 0 }, 'platform')),
    special,
    el('h2', { textContent: 'سداد في انتظار التأكيد' }),
    ...payments.map((p) => el('p', {}, `${p.storeId}: ${p.amount} جنيه، ${p.ref} `,
      el('button', { textContent: 'أكد', onclick: () => approve(p) }))));
}
