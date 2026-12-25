// طلبات العميل والتاجر والأدمن
import { el } from '../../shared/dom.js';
import { list } from '../../shared/db.js';
import { currentUser, isAdmin } from '../auth/auth.data.js';
import { orderRow } from './order.view.js';

function section(title, role, uid, filter) {
  const rows = el('ul', { className: 'rows' });
  const refresh = async () => {
    const orders = (await list('orders', ...filter)).sort((a, b) => b.createdAt - a.createdAt);
    rows.replaceChildren(...(orders.length ? orders.map((o) => orderRow(o, role, uid, refresh))
      : [el('li', { textContent: 'مفيش طلبات.' })]));
  };
  refresh().catch(() => rows.replaceChildren(el('li', { textContent: 'ماقدرناش نحمل الطلبات.' })));
  return el('section', { className: 'block' }, el('h2', { textContent: title }), rows);
}

export async function ordersPage() {
  const user = await currentUser();
  if (!user) return el('p', { className: 'block', textContent: 'سجل دخول علشان تشوف طلباتك.' });
  const { uid } = user;
  return el('div', {},
    section('طلباتي', 'customer', uid, ['customerId', uid]),
    section('طلبات متجري', 'merchant', uid, ['storeId', uid]),
    (await isAdmin(uid)) ? section('كل الطلبات', 'admin', uid, []) : '');
}
