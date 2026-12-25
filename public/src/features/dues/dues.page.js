// مستحقات التاجر وكوبوناته
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { getOne, save } from '../../shared/db.js';
import { currentUser } from '../auth/auth.data.js';
import { defaults } from './dues.logic.js';

export async function duesPage() {
  const user = await currentUser();
  const store = user && await getOne('stores', user.uid);
  if (store?.status !== 'approved') return el('p', { className: 'block', textContent: 'الصفحة دي للتجار الموافق عليهم.' });
  const settings = (await getOne('settings', 'platform')) ?? defaults;
  return el('div', { className: 'block' },
    el('h1', { textContent: `المستحق عليك: ${(store.owed ?? 0).toFixed(2)} جنيه` }),
    el('p', { textContent: `لو وصل ${store.limitOverride ?? settings.limit} جنيه، الطلبات الجديدة بتقف لحد السداد.` }),
    el('p', { textContent: `طرق السداد: ${settings.payMethods || 'لسه الإدارة ماضافتهاش.'}` }),
    buildForm([{ name: 'amount', label: 'المبلغ المحول', type: 'number' }, { name: 'ref', label: 'رقم العملية' }],
      {}, 'بلّغ بالسداد', async (data) => {
        await save('duePayments', { ...data, storeId: user.uid, status: 'pending' });
        alert('وصل للإدارة.');
      }),
    el('h2', { textContent: 'كوبون جديد' }),
    buildForm([{ name: 'code', label: 'الكود' }, { name: 'percent', label: 'نسبة الخصم %', type: 'number' },
      { name: 'active', label: 'مفعّل', type: 'checkbox' }], { active: true }, 'احفظ الكوبون',
      async ({ code, percent, active }) => {
        await save('coupons', { percent, active }, `${user.uid}_${code.toUpperCase()}`);
        alert('اتحفظ. نفس الكود مرة تانية بيعدله.');
      }));
}
