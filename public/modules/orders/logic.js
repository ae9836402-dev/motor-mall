import { governorates, governoratesEn } from '../../core/places.js';
export { governorates, governoratesEn };


export function checkShipping(s) {
  if (String(s.name ?? '').trim().length < 3) return 'errName';
  if (!governorates.includes(s.governorate)) return 'errGov';
  if (s.city.trim().length < 2 || s.address.trim().length < 5) return 'errAddress';
  if (!/^\+?\d{8,15}$/.test(s.phone) || (s.altPhone && !/^\+?\d{8,15}$/.test(s.altPhone))) return 'errPhone';
  return null;
}
// نفس القواعد موجودة في firestore.rules.
export function nextStatuses(status, role) {
  const map = { seller: { pending: ['accepted', 'cancelled'], accepted: ['delivered'] }, buyer: { awaiting_payment: ['cancelled'], pending: ['cancelled'], delivered: ['completed'] } };
  return map[role]?.[status] ?? [];
}

export { hasContact } from '../../core/contact.js';

// مراحل تفصيلية جوه الحالة: بعد القبول (تجهيز ثم تغليف)، وبعد الشحن (خرج للتسليم).
export const stageOf = (o) => (o.status === 'accepted' && ['preparing', 'packed'].includes(o.stage) ? o.stage : o.status === 'delivered' && o.stage === 'out' ? 'out' : o.status);
export const nextStage = (o) => ({ accepted: 'preparing', preparing: 'packed', delivered: 'out' })[stageOf(o)] ?? null;
