// تبويب طلبات المتجر: فلاتر، طباعة، ومشاركة.
import { el, card } from '../../core/dom.js';
import * as data from './data.js';

const sold = async (fb, uid, storeId) => (await data.list(fb, fb.store.where('sellerId', '==', uid))).filter((o) => !storeId || o.storeId === storeId).sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds);
export const freshCount = async (fb, uid, storeId) => (await sold(fb, uid, storeId)).filter((o) => o.status === 'pending').length;

const today = (o) => new Date((o.createdAt?.seconds ?? 0) * 1000).toDateString() === new Date().toDateString();
const FILTERS = { all: () => true, today, fresh: (o) => o.status === 'pending', running: (o) => ['accepted', 'delivered'].includes(o.status), done: (o) => o.status === 'completed', cancelled: (o) => ['cancelled', 'refunded'].includes(o.status) };

// طباعة جزء بس من الصفحة.
function print(nodes) {
  const area = el('div', { className: 'print-area' }, ...nodes.map((n) => n.cloneNode(true)));
  document.body.append(area); document.body.classList.add('printing');
  addEventListener('afterprint', () => { area.remove(); document.body.classList.remove('printing'); }, { once: true });
  window.print();
}

export async function incoming({ t, lang, storeId }, fb, uid) {
  const all = await sold(fb, uid, storeId);
  const out = el('div', {});
  let cards = [];
  const row = (o) => {
    const s = o.shipping ?? {};
    const text = `${o.title} × ${o.qty} — ${o.total + (o.shippingFee ?? 0)}\n${s.name ?? ''} ${s.phone ?? ''}\n${s.governorate ?? ''} ${s.city ?? ''} ${s.address ?? ''}`;
    const node = el('div', { className: 'card' }, el('a', { href: `#/order?id=${o.id}` }, el('strong', { textContent: o.title })),
      el('p', { textContent: `${o.qty} × · ${o.total + (o.shippingFee ?? 0)} · ${t(`orders.${o.status}`)} · ${new Date((o.createdAt?.seconds ?? 0) * 1000).toLocaleDateString(lang === 'ar' ? 'ar-EG' : 'en-GB')}` }),
      el('p', { textContent: `${s.name ?? ''} · ${s.phone ?? ''} · ${s.governorate ?? ''} ${s.city ?? ''} ${s.address ?? ''}` }));
    node.append(el('div', { className: 'filters noprint' }, el('button', { type: 'button', textContent: t('orders.print'), onclick: () => print([node]) }),
      el('button', { type: 'button', textContent: t('orders.share'), onclick: async () => { try { if (navigator.share) await navigator.share({ text }); else await navigator.clipboard.writeText(text); } catch { /* المستخدم لغى المشاركة */ } } })));
    return node;
  };
  const bar = el('div', { className: 'tabs' }, ...Object.keys(FILTERS).map((key) => el('button', { type: 'button', textContent: `${t(`orders.f_${key}`)} (${all.filter(FILTERS[key]).length})`, onclick: (e) => draw(key, e.target) })));
  const draw = (key, button) => {
    for (const b of bar.children) b.setAttribute('aria-selected', String(b === button));
    cards = all.filter(FILTERS[key]).map(row);
    out.replaceChildren(...(cards.length ? cards : [card(t('orders.none'))]));
  };
  draw('all', bar.firstChild);
  return el('div', {}, bar, el('button', { type: 'button', textContent: t('orders.printAll'), onclick: () => print(cards) }), out);
}
