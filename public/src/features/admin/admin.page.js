// لوحة الأدمن
import { duesAdmin } from '../dues/dues.admin.js';
import { contentAdmin } from '../content/content.js';
import { idCards } from '../store/id-cards.js';
import { el } from '../../shared/dom.js';
import { crudSection } from '../../shared/crud.js';
import { list, save } from '../../shared/db.js';
import { conditions } from '../../config/conditions.js';
import { currentUser, isAdmin } from '../auth/auth.data.js';

const nameField = { name: 'name', label: 'الاسم' };
const statuses = [
  { id: 'pending', name: 'في الانتظار' },
  { id: 'approved', name: 'موافق عليه' },
  { id: 'rejected', name: 'مرفوض' },
];

export async function adminPage() {
  const user = await currentUser();
  if (!user || !(await isAdmin(user.uid))) {
    return el('p', { className: 'block', textContent: 'الصفحة دي للأدمن بس.' });
  }
  const makes = await list('vehicleMakes');
  const seed = el('button', { textContent: 'ضيف أقسام الحالة الأربعة', onclick: async () => {
    for (const c of conditions) await save('conditions', { name: c.name }, c.id);
    location.reload();
  } });
  return el('div', {},
    await duesAdmin(), await idCards(), contentAdmin(),
    crudSection({ title: 'طلبات المتاجر', collection: 'stores', canAdd: false,
      fields: [nameField, { name: 'status', label: 'الحالة', options: statuses }] }),
    crudSection({ title: 'أقسام القطع', collection: 'categories', fields: [nameField] }),
    el('div', { className: 'block' }, seed),
    crudSection({ title: 'حالة القطعة', collection: 'conditions', fields: [nameField] }),
    crudSection({ title: 'ماركات العربيات (حدّث الصفحة بعد الإضافة)', collection: 'vehicleMakes', fields: [nameField] }),
    crudSection({ title: 'الموديلات', collection: 'vehicleModels',
      fields: [{ name: 'makeId', label: 'الماركة', options: makes }, nameField] }));
}
