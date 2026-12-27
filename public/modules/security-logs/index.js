import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';

const tab = (name, line) => async ({ t }, fb) => {
  const { collection, query, orderBy, limit, getDocs } = fb.store;
  const found = (await getDocs(query(collection(fb.db, name), orderBy('createdAt', 'desc'), limit(50)))).docs;
  if (!found.length) return card(t('security-logs.none'));
  return el('details', {}, el('summary', { textContent: `${found.length}` }), ...found.map((d) => card(`${d.data().createdAt?.toDate().toLocaleString() ?? ''} · ${line(d.data())}`)));
};

export default {
  id: 'security-logs',
  requires: ['admin'],
  slots: { 'admin:tabs': [
    { order: 85, label: 'security-logs.access', render: tab('accessLog', (d) => `${d.admin} → ${d.owner}`) },
    { order: 86, label: 'security-logs.errors', render: tab('errorLog', (d) => `${d.path} · ${d.message}`) },
  ] },
  strings: words({ access: ['سجل الاطلاع على الرقم القومي', 'National ID access log'], errors: ['أخطاء الموقع', 'Site errors'], none: ['السجل فاضي.', 'Empty.'] }),
};
