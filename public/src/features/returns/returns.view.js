// تفاصيل المرتجع جوه الطلب
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { getOne } from '../../shared/db.js';
import { reasons, canComplain } from './returns.logic.js';
import { openReturn, setReturn } from './returns.data.js';

const names = { negotiating: 'تفاوض', agreed: 'تم الاتفاق على المرتجع', withdrawn: 'العميل قفل الطلب',
  complaint: 'شكوى عند الأدمن', approved: 'الأدمن حكم بالمرتجع', denied: 'الأدمن رفض الشكوى' };

export const returnForm = (order, refresh) => buildForm([
  { name: 'reason', label: 'السبب', options: reasons },
  { name: 'car', label: 'عربيتك (الموديل والسنة)' },
  { name: 'description', label: 'اشرح المشكلة (30 حرف على الأقل)', type: 'textarea' },
  { name: 'image', label: 'صورة إثبات', type: 'image' },
], {}, 'ابعت طلب المرتجع', async (data) => { await openReturn(order, data); await refresh(); });

export async function returnPanel(order, role, refresh) {
  const item = await getOne('returns', order.id);
  if (!item) return el('p', { textContent: 'مفيش طلب مرتجع.' });
  const settings = await getOne('settings', 'platform');
  const open = item.status === 'negotiating';
  const actions = [];
  const add = (label, status) => actions.push(el('button', { textContent: label, onclick: async () => {
    if (!confirm(`${label}؟`)) return;
    try { await setReturn(order, status); await refresh(); } catch (e) { console.error(e); alert('ماتنفذش. جرّب تاني.'); }
  } }));
  if (role === 'merchant' && (open || item.status === 'complaint')) add('أوافق على المرتجع', 'agreed');
  if (role === 'customer' && open) {
    add('اتفقنا، اقفل الطلب', 'withdrawn');
    if (canComplain(item.openedAt, settings.negotiationDays)) add('مااتفقناش، قدّم شكوى', 'complaint');
    else actions.push(el('p', { textContent: `تقدر تشتكي بعد ${settings.negotiationDays} يوم من فتح الطلب. اتفاوضوا في المحادثة.` }));
  }
  if (role === 'admin' && item.status === 'complaint') { add('حكم بالمرتجع', 'approved'); add('ارفض الشكوى', 'denied'); }
  return el('div', {},
    ...[`الحالة: ${names[item.status]}`, `السبب: ${reasons.find((r) => r.id === item.reason).name}`,
      `العربية: ${item.car}`, item.description].map((textContent) => el('p', { textContent })),
    item.image ? el('img', { src: item.image, alt: 'صورة الإثبات', className: 'photo' }) : '',
    ...actions);
}
