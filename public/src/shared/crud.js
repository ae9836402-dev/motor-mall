// قسم جاهز: عرض وإضافة وتعديل وحذف لأي مجموعة
import { el } from './dom.js';
import { buildForm } from './form.js';
import { list, save, remove } from './db.js';

export function crudSection({ title, collection, fields, extra = {}, filter = [], canAdd = true }) {
  const rows = el('ul', { className: 'rows' });
  const editor = el('div');
  const open = (item = {}) => editor.replaceChildren(buildForm(fields, item, 'حفظ', async (data) => {
    await save(collection, { ...data, ...extra }, item.id);
    editor.replaceChildren();
    await refresh();
  }));
  async function refresh() {
    const items = await list(collection, ...filter);
    rows.replaceChildren(...items.map((item) => el('li', {},
      el('span', { textContent: `${item.name}${item.status ? ` (${item.status})` : ''}` }),
      el('button', { textContent: 'تعديل', onclick: () => open(item) }),
      el('button', { textContent: 'حذف', onclick: async () => {
        if (!confirm(`تمسح "${item.name}"؟`)) return;
        await remove(collection, item.id);
        await refresh();
      } }))));
  }
  refresh().catch(() => rows.replaceChildren(el('li', { textContent: 'ماقدرناش نحمل البيانات.' })));
  return el('section', { className: 'block' },
    el('h2', { textContent: title }),
    canAdd ? el('button', { textContent: 'إضافة', onclick: () => open() }) : '',
    editor, rows);
}
