// شكل الطلب الواحد
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { statusNames, nextStatuses } from './orders.logic.js';
import { reviewForm } from '../reviews/reviews.js';
import { returnForm, returnPanel } from '../returns/returns.view.js';
import { setStatus, listMessages, sendMessage } from './orders.data.js';

export function orderRow(order, role, uid, refresh) {
  const chat = el('div');
  const openChat = async () => {
    const messages = await listMessages(order.id);
    chat.replaceChildren(
      ...messages.map((m) => el('p', { textContent: `${m.from === uid ? 'أنت' : 'الطرف التاني'}: ${m.text}` })),
      buildForm([{ name: 'text', label: 'رسالتك' }], {}, 'ابعت', async ({ text }) => {
        await sendMessage(order.id, uid, text);
        await openChat();
      }));
  };
  const change = async (status) => {
    try { await setStatus(order, status); await refresh(); }
    catch (error) { console.error(error); alert('الحالة ماتغيرتش. حدّث الصفحة وجرّب تاني.'); }
  };
  const info = [`${order.name} × ${order.qty} (${order.total} جنيه): ${statusNames[order.status]}`];
  if (role !== 'customer') info.push(`${order.phone}، ${order.address}`);
  return el('li', { className: 'order' },
    ...info.map((textContent) => el('p', { textContent })),
    ...nextStatuses(role, order.status).map((s) => el('button', { textContent: statusNames[s], onclick: () => change(s) })),
    el('button', { textContent: 'المحادثة', onclick: openChat }),
    role === 'customer' && order.status === 'received'
      ? el('button', { textContent: 'قيّم القطعة', onclick: () => chat.replaceChildren(reviewForm(order)) }) : '',
    role === 'customer' && ['shipped', 'received'].includes(order.status)
      ? el('button', { textContent: 'طلب مرتجع', onclick: () => chat.replaceChildren(returnForm(order, refresh)) }) : '',
    ['issue', 'returned', 'resolved'].includes(order.status)
      ? el('button', { textContent: 'تفاصيل المرتجع', onclick: async () => chat.replaceChildren(await returnPanel(order, role, refresh), el('button', { textContent: 'المحادثة', onclick: openChat })) }) : '',
    chat);
}
