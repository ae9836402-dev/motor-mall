// تحكم الأدمن في الإشعارات وعرض النتائج. كله مفتوح افتراضيًا.
import { el, field } from '../../core/dom.js';
import { touch } from '../../core/catalog.js';
import { words } from '../../core/i18n.js';

const defaults = { requestNotify: true, pushAll: true, returnNotify: true, pageSize: 12, maxParts: 0, cacheHours: 6, maxStores: 5 };

async function adminTab({ t }, fb) {
  const ref = fb.store.doc(fb.db, 'settings', 'limits');
  const cfg = { ...defaults, ...(await fb.store.getDoc(ref)).data() };
  const inputs = Object.fromEntries(Object.entries(defaults).map(([k, v]) => [k, typeof v === 'boolean'
    ? el('input', { type: 'checkbox', checked: cfg[k] }) : el('input', { type: 'number', min: k === 'pageSize' ? '1' : '0', step: '1', value: cfg[k] })]));
  const note = el('p', { role: 'status' });
  const save = el('button', { type: 'button', className: 'btn', textContent: t('limits.save'), onclick: async () => {
    const value = Object.fromEntries(Object.entries(inputs).map(([k, i]) => [k, i.type === 'checkbox' ? i.checked : Math.max(Number(i.min), Math.trunc(Number(i.value)) || 0)]));
    try { await fb.store.setDoc(ref, value); await touch(fb, { all: true }); note.textContent = t('limits.saved'); }
    catch (error) { console.error(error); note.textContent = t('failed'); }
  } });
  return el('div', { className: 'card stack' }, ...Object.entries(inputs).map(([k, i]) => field(t(`limits.${k}`), i)), save, note);
}

export default {
  id: 'limits',
  slots: { 'admin:tabs': [{ order: 12, label: 'limits.title', render: adminTab }] },
  strings: words({ title: ['الإشعارات والعرض', 'Notifications & display'], requestNotify: ['إشعار التجار بطلبات القطع', 'Notify sellers of part requests'], pushAll: ['تنبيه الموبايل لكل التجار', 'Phone push to all sellers'], returnNotify: ['إشعار التاجر بطلب المرتجع', 'Notify seller of returns'], pageSize: ['عدد النتائج في كل دفعة', 'Results per page'], maxParts: ['أقصى عدد قطع في البحث (0 = من غير حد)', 'Max parts in search (0 = unlimited)'], cacheHours: ['تجديد النسخة المحفوظة للقطع كل كام ساعة (0 = قراءة مباشرة)', 'Refresh cached catalog every N hours (0 = off)'], maxStores: ['أقصى عدد متاجر للتاجر', 'Max stores per seller'], save: ['حفظ', 'Save'], saved: ['تم الحفظ.', 'Saved.'] }),
};
