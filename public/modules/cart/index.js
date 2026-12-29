import { el, page, card } from '../../core/dom.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { read, write, add, clampQty } from './logic.js';

async function view(ctx) {
  const { t } = ctx;
  const source = ctx.slot('parts:source')[0];
  const lines = (await Promise.all(read().map(async (item) => ({ ...item, part: source && await safely(() => source.one(item.id), null) })))).filter((l) => l.part);
  if (!lines.length) return page(t('cart.title'), t('cart.intro'), card(t('cart.empty')), el('a', { className: 'btn', href: '#/parts', textContent: t('cart.browse') }));
  const total = el('h2', {});
  const sum = () => { total.textContent = `${t('cart.total')} ${lines.reduce((s, l) => s + l.part.price * l.qty, 0)}`; };
  const save = () => { write(lines.map(({ id, qty }) => ({ id, qty }))); sum(); };
  const rows = lines.map((line) => {
    const qty = el('input', { type: 'number', min: '1', max: '99', value: line.qty, 'aria-label': t('cart.qty') });
    qty.onchange = () => { line.qty = clampQty(qty.value); qty.value = line.qty; save(); };
    const row = el('div', { className: 'card filters' }, el('strong', { textContent: `${line.part.title} (${line.part.price})` }), qty,
      el('button', { type: 'button', textContent: t('cart.remove'), onclick: () => { lines.splice(lines.indexOf(line), 1); row.remove(); save(); } }));
    return row;
  });
  sum();
  const checkout = await Promise.all(ctx.slot('cart:checkout').map((s) => safely(() => s.render(ctx, lines, () => write([])), card(t('failed')))));
  return page(t('cart.title'), t('cart.intro'), ...rows, total, ...checkout);
}

export default {
  id: 'cart',
  requires: ['parts'],
  routes: { '/cart': view },
  slots: {
    'header:icons': [{ order: 10, render: ({ t }) => {
      const badge = el('b', { className: 'badge' });
      const count = () => { const n = read().reduce((s, i) => s + i.qty, 0); badge.textContent = n; badge.hidden = !n; };
      count(); addEventListener('cart:changed', count, { once: true });
      return el('a', { href: '#/cart', className: 'icon', 'aria-label': t('cart.title') }, '🛒', badge);
    } }],
    'part:actions': [{ render: ({ t }, id) => el('button', { type: 'button', className: 'btn', textContent: t('cart.add'), onclick: () => { if (write(add(read(), id))) location.hash = '/cart'; } }) }],
  },
  strings: words({ title: ['السلة', 'Cart'], intro: ['راجع قطعك قبل الطلب.', 'Review before ordering.'], empty: ['السلة فاضية.', 'Your cart is empty.'], browse: ['تصفح القطع', 'Browse parts'], qty: ['الكمية', 'Quantity'], remove: ['شيل', 'Remove'], total: ['إجمالي القطع (ج.م):', 'Parts total (EGP):'], add: ['أضف للسلة', 'Add to cart'] }),
};
