// حالات الطلب (لازم تطابق rules/firestore.rules)
export const statusNames = {
  pending: 'جديد', accepted: 'مقبول', rejected: 'مرفوض', cancelled: 'ملغي', shipped: 'اتشحن',
  received: 'استلمه العميل', issue: 'فيه طلب مرتجع', returned: 'مرتجع', resolved: 'اتقفل',
};
const transitions = {
  merchant: { pending: ['accepted', 'rejected'], accepted: ['shipped'] },
  customer: { pending: ['cancelled'], shipped: ['received'] },
};
export const nextStatuses = (role, status) => transitions[role]?.[status] ?? [];
