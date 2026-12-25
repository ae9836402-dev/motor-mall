// اطلب قطعة: العميل يطلب والتجار يبعتوا عروض
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { list, save, getOne, remove } from '../../shared/db.js';
import { currentUser } from '../auth/auth.data.js';

const requestFields = [
  { name: 'part', label: 'القطعة المطلوبة' },
  { name: 'car', label: 'العربية وسنة الصنع' },
];
const offerFields = [
  { name: 'price', label: 'السعر (جنيه)', type: 'number' },
  { name: 'phone', label: 'موبايل المتجر', type: 'tel' },
  { name: 'note', label: 'ملاحظة', optional: true },
];
const title = (r) => el('p', { textContent: `${r.part} - ${r.car}` });

export async function requestsPage() {
  const user = await currentUser();
  if (!user) return el('p', { className: 'block', textContent: 'سجل دخول علشان تطلب قطعة.' });
  const { uid } = user;
  const [store, mine] = await Promise.all([getOne('stores', uid), list('requests', 'customerId', uid)]);

  const myRows = await Promise.all(mine.map(async (r) => {
    const offers = await list(`requests/${r.id}/offers`);
    return el('li', { className: 'order' }, title(r),
      ...offers.map((o) => el('p', { textContent: `${o.storeName}: ${o.price} جنيه، ${o.phone} ${o.note}` })),
      el('button', { textContent: 'امسح الطلب', onclick: async () => { await remove('requests', r.id); location.reload(); } }));
  }));

  const openRows = store?.status === 'approved'
    ? (await list('requests')).filter((r) => r.customerId !== uid).map((r) => el('li', { className: 'order' }, title(r),
        buildForm(offerFields, {}, 'ابعت عرضك', async (offer) => {
          await save(`requests/${r.id}/offers`, { ...offer, storeName: store.name }, uid);
          alert('عرضك وصل.');
        })))
    : null;

  return el('div', { className: 'block' },
    el('h1', { textContent: 'اطلب قطعة' }),
    buildForm(requestFields, {}, 'انشر الطلب', async (data) => {
      await save('requests', { ...data, customerId: uid });
      location.reload();
    }),
    el('ul', { className: 'rows' }, ...myRows),
    openRows ? el('section', {}, el('h2', { textContent: 'طلبات العملاء' }), el('ul', { className: 'rows' }, ...openRows)) : '');
}
