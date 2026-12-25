// السلة وتأكيد الطلب
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { getOne } from '../../shared/db.js';
import { currentUser } from '../auth/auth.data.js';
import { createOrder } from '../orders/orders.data.js';
import { readCart, writeCart } from './cart.data.js';
import { removeItem } from './cart.logic.js';

export async function cartPage() {
  const items = (await Promise.all(readCart().map(async (i) => {
    const part = await getOne('parts', i.partId).catch(() => null);
    return part && { ...i, part };
  }))).filter(Boolean);
  if (!items.length) return el('p', { className: 'block', textContent: 'السلة فاضية. اختار قطعة من الرئيسية.' });
  const total = items.reduce((sum, i) => sum + i.part.price * i.qty, 0);
  const user = await currentUser();
  const fields = [{ name: 'phone', label: 'رقم الموبايل', type: 'tel' }, { name: 'address', label: 'العنوان' },
    { name: 'coupon', label: 'كود الخصم', optional: true }];
  return el('div', {},
    el('div', { className: 'block' },
      el('ul', { className: 'rows' }, ...items.map((i) => el('li', {},
        el('span', { textContent: `${i.part.name} × ${i.qty}: ${i.part.price * i.qty} جنيه` }),
        el('button', { textContent: 'حذف', onclick: () => { writeCart(removeItem(readCart(), i.partId)); location.reload(); } })))),
      el('p', { textContent: `الإجمالي: ${total} جنيه، والدفع للتاجر.` })),
    user ? buildForm(fields, {}, 'أكد الطلب', async (contact) => {
      for (const i of items) {
        await createOrder(user.uid, i.partId, i.part, i.qty, contact);
        writeCart(removeItem(readCart(), i.partId));
      }
      location.hash = '#/orders';
    }) : el('p', { className: 'block', textContent: 'سجل دخول من "حسابي" علشان تأكد الطلب.' }));
}
