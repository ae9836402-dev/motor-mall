export const governorates = 'القاهرة,الجيزة,الإسكندرية,الدقهلية,البحر الأحمر,البحيرة,الفيوم,الغربية,الإسماعيلية,المنوفية,المنيا,القليوبية,الوادي الجديد,السويس,أسوان,أسيوط,بني سويف,بورسعيد,دمياط,الشرقية,جنوب سيناء,كفر الشيخ,مطروح,الأقصر,قنا,شمال سيناء,سوهاج'.split(',');

export function checkShipping(s) {
  if (!governorates.includes(s.governorate)) return 'errGov';
  if (s.city.trim().length < 2 || s.address.trim().length < 5) return 'errAddress';
  if (!/^\+?\d{8,15}$/.test(s.phone) || (s.altPhone && !/^\+?\d{8,15}$/.test(s.altPhone))) return 'errPhone';
  return null;
}
// نفس القواعد موجودة في firestore.rules.
export function nextStatuses(status, role) {
  const map = { seller: { pending: ['accepted', 'cancelled'], accepted: ['delivered'] }, buyer: { pending: ['cancelled'], delivered: ['completed'] } };
  return map[role]?.[status] ?? [];
}

export { hasContact } from '../../core/contact.js';
