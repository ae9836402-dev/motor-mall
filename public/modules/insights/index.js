// «نظرة عامة» و«لوحة البيانات» للمتجر، وعدّ الزوار (مرة لكل زائر في اليوم).
import { el, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { safely } from '../../core/safe.js';
import { lineChart, donut } from '../../core/charts.js';
import { summarize, series, stamp } from './logic.js';

const rows = async (fb, name, ...rules) => (await fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, name), ...rules))).docs.map((d) => ({ id: d.id, ...d.data() }));
async function load(fb, uid, storeId) {
  const orders = (await rows(fb, 'orders', fb.store.where('sellerId', '==', uid))).filter((o) => !storeId || o.storeId === storeId);
  const parts = (await rows(fb, 'parts', fb.store.where('ownerId', '==', uid))).filter((p) => !storeId || p.storeId === storeId);
  const stats = await safely(async () => (await fb.store.getDoc(fb.store.doc(fb.db, 'storeStats', storeId))).data() ?? {}, {});
  return { orders: orders.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds), parts, stats };
}
async function rating(fb, parts) {
  const ids = parts.slice(0, 90).map((p) => p.id);
  const stars = [];
  for (let i = 0; i < ids.length; i += 30) stars.push(...(await safely(() => rows(fb, 'reviews', fb.store.where('partId', 'in', ids.slice(i, i + 30))), [])).map((r) => r.rating));
  return stars.length ? `${(stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1)} ★ (${stars.length})` : '—';
}
const kpi = (label, value) => el('div', { className: 'card kpi' }, el('strong', { textContent: value }), el('span', { textContent: label }));
const box = (title, ...content) => el('div', { className: 'card' }, el('h3', { textContent: title }), ...content);
const chart = (t, orders) => {
  const holder = el('div', {});
  const buttons = [[1, 'today'], [7, 'd7'], [30, 'd30'], [90, 'd90']].map(([days, key]) => el('button', { type: 'button', textContent: t(`insights.${key}`), onclick: () => draw(days) }));
  const draw = (days) => holder.replaceChildren(lineChart(series(orders, Math.max(days, 2)), t('insights.performance')));
  draw(30);
  return box(t('insights.performance'), el('div', { className: 'filters' }, ...buttons), holder);
};
const statusDonut = (t, s) => {
  const parts = [['done', s.done, '#0f766e'], ['running', s.running + s.fresh, '#d99a00'], ['cancelled', s.cancelled, '#c8102e']];
  return box(t('insights.statuses'), donut(parts.map(([, value, color]) => ({ value, color })), t('insights.statuses')), ...parts.map(([key, value, color]) => { const dot = el('b', { textContent: '● ' }); dot.style.color = color; return el('p', {}, dot, `${t(`insights.${key}`)}: ${value}`); }));
};
const visitors = (stats, days) => Array.from({ length: days }, (_, i) => stats[`d${stamp(Date.now() - i * 864e5)}`] ?? 0).reduce((a, b) => a + b, 0);

async function overview({ t, lang, storeId }, fb, uid, stores) {
  const store = stores.find((s) => s.id === storeId);
  if (!store) return card(t('insights.none'));
  const { orders, parts, stats } = await load(fb, uid, storeId);
  const s = summarize(orders);
  const url = `${location.origin}/store/${storeId}`;
  const copy = el('button', { type: 'button', textContent: t('insights.copy'), onclick: async () => { try { await navigator.clipboard.writeText(url); copy.textContent = t('insights.copied'); } catch { copy.textContent = url; } } });
  const link = (text, href) => el('a', { className: 'btn', href, target: '_blank', rel: 'noopener', textContent: text });
  const active = parts.filter((p) => p.active && !p.hidden).length;
  const info = [['place', [store.governorate, store.city].filter(Boolean).join(' · ') || '—'], ['state', t(store.paused ? 'insights.paused' : 'insights.live')], ['active', `${active} / ${parts.length}`], ['views', stats.total ?? 0]];
  const todo = [['logo', store.logo], ['cover', store.cover], ['tagline', store.tagline], ['about', (store.about ?? '').length >= 40], ['policy', store.policy && store.returnPolicy], ['part', parts.length]].filter(([, ok]) => !ok);
  return el('div', {},
    box(store.name, ...info.map(([key, value]) => el('p', { textContent: `${t(`insights.${key}`)}: ${value}` }))),
    box(t('insights.share'), el('input', { readOnly: true, value: url, 'aria-label': t('insights.share') }), el('div', { className: 'filters' }, copy,
      link('Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`), link('WhatsApp', `https://wa.me/?text=${encodeURIComponent(`${store.name} ${url}`)}`))),
    el('div', { className: 'grid kpis' }, ...[['parts', parts.length], ['total', s.total], ['fresh', s.fresh], ['running', s.running], ['done', s.done], ['cancelled', s.cancelled], ['sales', s.sales], ['runningValue', s.runningValue], ['average', s.average], ['buyers', `${s.buyers} (${s.repeat})`], ['rating', await rating(fb, parts)], ['visitors30', visitors(stats, 30)]].map(([key, value]) => kpi(t(`insights.${key}`), value))),
    chart(t, orders), statusDonut(t, s),
    box(t('insights.top'), ...(s.top.length ? s.top.map(([title, qty]) => el('p', { textContent: `${title} — ${qty}` })) : [el('p', { textContent: t('insights.none') })])),
    box(t('insights.latest'), ...(orders.length ? orders.slice(0, 5).map((o) => el('p', {}, el('a', { href: `#/order?id=${o.id}`, textContent: `${o.title} · ${o.shipping?.name ?? ''} · ${o.total + (o.shippingFee ?? 0)} · ${t(`orders.${o.status}`)} · ${new Date((o.createdAt?.seconds ?? 0) * 1000).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}` }))) : [el('p', { textContent: t('insights.none') })])),
    todo.length ? box(t('insights.improve'), ...todo.map(([key]) => el('p', {}, el('a', { href: `#/merchant?store=${storeId}&tab=${key === 'part' ? 'parts' : ['logo', 'cover'].includes(key) ? 'stores.design' : 'stores.settings'}`, textContent: `• ${t(`insights.todo_${key}`)}` })))) : null);
}

async function data({ t, storeId }, fb, uid) {
  const { orders, stats } = await load(fb, uid, storeId);
  const s = summarize(orders);
  const due = await safely(async () => (await fb.store.getDoc(fb.store.doc(fb.db, 'dues', uid))).data()?.balance ?? 0, 0);
  const commission = orders.filter((o) => o.status !== 'cancelled' && o.status !== 'refunded').reduce((n, o) => n + (o.fee ?? o.commission ?? 0), 0);
  const cfg = await safely(async () => (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data() ?? {}, {});
  const paid = await safely(async () => (await rows(fb, 'duesProofs', fb.store.where('uid', '==', uid))).filter((p) => p.status === 'approved').reduce((n, p) => n + p.amount, 0), 0);
  const limit = (cfg.duesLimitOn ?? true) ? cfg.duesLimit ?? 100 : 0;
  const used = limit ? Math.min(100, Math.max(0, Math.round(due / limit))) : 0;
  const meter = limit ? box(t('insights.limit'), el('progress', { max: 100, value: used }), el('p', { textContent: `${due / 100} / ${limit} (${used}%)` })) : null;
  const buyers = Object.values(orders.reduce((m, o) => {
    const c = (m[o.buyerId] ??= { name: o.shipping?.name ?? '', count: 0, total: 0 });
    c.count++; if (o.status === 'completed') c.total += o.total;
    return m;
  }, {})).sort((a, b) => b.total - a.total).slice(0, 50);
  return el('div', {}, meter, box(t('insights.customers'), ...(buyers.length ? buyers.map((c) => el('p', { textContent: `${c.name} · ${c.count} · ${c.total}` })) : [el('p', { textContent: t('insights.none') })])),
    el('div', { className: 'grid kpis' }, kpi(t('insights.paid'), paid), kpi(t('insights.commission'), commission / 100), kpi(t('insights.due'), due / 100), kpi(t('insights.visitors7'), visitors(stats, 7)), kpi(t('insights.visitors30'), visitors(stats, 30)), kpi(t('insights.repeat'), s.repeat)),
    box(t('insights.last14'), lineChart(series(orders, 14), t('insights.last14'))), statusDonut(t, s),
    box(t('insights.top'), ...s.top.map(([title, qty]) => el('p', { textContent: `${title} — ${qty}` }))));
}

// زيارة المتجر: مرة لكل متصفح في اليوم.
async function record(fb, storeId) {
  const key = `seen:${storeId}`;
  const today = stamp(Date.now());
  try { if (localStorage.getItem(key) === today) return; localStorage.setItem(key, today); } catch { return; }
  await fetch('/api/view', { method: 'POST', body: JSON.stringify({ storeId }) });
}

export default {
  id: 'insights',
  requires: ['stores', 'orders'],
  slots: { 'store:manage': [{ order: 1, label: 'insights.overview', render: overview }, { order: 2, label: 'insights.data', render: data }], 'store:view': [{ record }] },
  strings: words({ overview: ['نظرة عامة', 'Overview'], data: ['لوحة البيانات', 'Analytics'], none: ['مفيش بيانات لسه.', 'No data yet.'], place: ['الموقع', 'Location'], state: ['الحالة', 'Status'], live: ['نشط', 'Active'], paused: ['متوقف مؤقتًا', 'Paused'], active: ['القطع النشطة', 'Active parts'], views: ['إجمالي المشاهدات', 'Total views'], share: ['رابط متجرك', 'Your store link'], copy: ['نسخ', 'Copy'], copied: ['اتنسخ', 'Copied'], parts: ['القطع', 'Parts'], total: ['إجمالي الطلبات', 'All orders'], fresh: ['جديدة تنتظر ردك', 'New'], running: ['جارية', 'In progress'], done: ['مكتملة', 'Completed'], cancelled: ['ملغاة / مرتجعة', 'Cancelled / refunded'], sales: ['مبيعات مكتملة (ج.م)', 'Sales (EGP)'], runningValue: ['قيمة الطلبات الجارية', 'Open value'], average: ['متوسط الطلب', 'Average order'], buyers: ['العملاء (المتكرر)', 'Buyers (repeat)'], repeat: ['عملاء متكررين', 'Repeat buyers'], rating: ['التقييم', 'Rating'], visitors7: ['زوار 7 أيام', 'Visitors 7d'], visitors30: ['زوار 30 يوم', 'Visitors 30d'], performance: ['أداء المتجر (المبيعات)', 'Sales performance'], today: ['اليوم', 'Today'], d7: ['7 أيام', '7 days'], d30: ['30 يوم', '30 days'], d90: ['90 يوم', '90 days'], statuses: ['حالات الطلبات', 'Order statuses'], top: ['أكتر القطع طلبًا', 'Top parts'], latest: ['آخر الطلبات', 'Latest orders'], improve: ['خطوات لتحسين متجرك', 'Improve your store'], todo_logo: ['ارفع شعار المتجر', 'Add a logo'], todo_cover: ['أضف صورة غلاف', 'Add a cover'], todo_tagline: ['اكتب شعارًا مختصرًا', 'Add a tagline'], todo_about: ['اكتب وصف للمتجر (40 حرف على الأقل)', 'Describe your store (40+ characters)'], todo_policy: ['حدد سياسة الشحن والاسترجاع', 'Set shipping and return policies'], todo_part: ['ضيف أول قطعة', 'Add your first part'], commission: ['العمولة المحسوبة', 'Commission'], due: ['المستحق عليك', 'Due'], customers: ['العملاء (الاسم · الطلبات · المشتريات)', 'Customers (name · orders · spent)'], paid: ['العمولة المسددة', 'Paid to platform'], limit: ['قربك من حد الإيقاف', 'Closeness to block limit'], last14: ['مبيعات آخر 14 يوم', 'Last 14 days'] }),
};
