import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';

async function seller({ t, storeId }, fb, uid) {
  const { collection, query, where, getDocs } = fb.store;
  const orders = (await getDocs(query(collection(fb.db, 'orders'), where('sellerId', '==', uid)))).docs.map((d) => d.data()).filter((o) => !storeId || o.storeId === storeId);
  const buyers = Object.values(orders.reduce((m, o) => {
    const c = (m[o.buyerId] ??= { name: o.shipping?.name ?? '', count: 0, total: 0 });
    c.count++; if (o.status === 'completed') c.total += o.total;
    return m;
  }, {})).sort((a, b) => b.total - a.total).slice(0, 50);
  const done = orders.filter((o) => o.status === 'completed');
  const best = Object.entries(done.reduce((m, o) => ({ ...m, [o.title]: (m[o.title] ?? 0) + o.qty }), {})).sort((a, b) => b[1] - a[1]).slice(0, 3);
  return el('div', { className: 'card' }, el('strong', { textContent: t('analytics.title') }),
    el('p', { textContent: `${t('analytics.orders')} ${orders.length} · ${t('analytics.done')} ${done.length} · ${t('analytics.sales')} ${done.reduce((s, o) => s + o.total, 0)}` }),
    ...best.map(([title, qty]) => el('p', { textContent: `${title}: ${qty}` })),
    el('strong', { textContent: t('analytics.customers') }), ...buyers.map((c) => el('p', { textContent: `${c.name} · ${c.count} · ${c.total}` })));
}

async function admin({ t }, fb) {
  // ترتيب محلي لتجنب الحاجة لفهرس.
  const days = (await fb.store.getDocs(fb.store.collection(fb.db, 'visits'))).docs.sort((a, b) => a.id.localeCompare(b.id)).slice(-14);
  return days.length ? el('div', { className: 'card' }, ...days.map((d) => el('p', { textContent: `${d.id}: ${d.data().count}` }))) : card(t('analytics.none'));
}

export default {
  id: 'analytics',
  slots: { 'store:manage': [{ order: 80, label: 'analytics.stats', render: seller }], 'admin:tabs': [{ order: 3, label: 'analytics.visits', render: admin }] },
  strings: words({ stats: ['الإحصائيات والعملاء', 'Stats & customers'], customers: ['العملاء (الاسم · الطلبات · المشتريات)', 'Customers'], title: ['تحليلات متجرك', 'Your analytics'], orders: ['الطلبات:', 'Orders:'], done: ['المكتملة:', 'Completed:'], sales: ['المبيعات:', 'Sales:'], visits: ['الزيارات (آخر 14 يوم)', 'Visits (14 days)'], none: ['لسه مفيش زيارات.', 'No visits yet.'] }),
};
