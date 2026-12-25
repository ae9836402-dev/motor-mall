// صفحة القطعة
import { el } from '../../shared/dom.js';
import { reviewsList } from '../reviews/reviews.js';
import { getOne } from '../../shared/db.js';
import { loadCatalog } from '../search/catalog.data.js';
import { readCart, writeCart } from '../cart/cart.data.js';
import { addItem } from '../cart/cart.logic.js';

export async function partPage(id) {
  const [part, catalog] = await Promise.all([getOne('parts', id), loadCatalog()]);
  if (!part) return el('p', { className: 'block', textContent: 'القطعة مش موجودة.' });
  const store = await getOne('stores', part.storeId);
  const nameOf = (items, key) => items.find((x) => x.id === key)?.name ?? '';
  const message = el('p', { role: 'status' });
  const lines = [
    `السعر: ${part.price} جنيه`,
    `المتجر: ${store.name}`,
    `القسم: ${nameOf(catalog.categories, part.categoryId)}`,
    `الحالة: ${nameOf(catalog.conditions, part.conditionId)}`,
    `تناسب: ${part.modelIds.map((m) => nameOf(catalog.models, m)).join('، ')} (${part.yearFrom} إلى ${part.yearTo})`,
    part.partNumber && `رقم القطعة: ${part.partNumber}`,
    part.warranty && `الضمان: ${part.warranty}`,
  ].filter(Boolean);
  return el('div', { className: 'block' },
    el('h1', { textContent: part.name }),
    part.image ? el('img', { src: part.image, alt: part.name, className: 'photo' }) : '',
    el('a', { href: `#/shop/${part.storeId}`, textContent: 'صفحة المتجر' }),
    ...lines.map((textContent) => el('p', { textContent })),
    el('button', { textContent: part.stock > 0 ? 'أضف للسلة' : 'غير متاحة', disabled: !(part.stock > 0),
      onclick: () => { writeCart(addItem(readCart(), id, part.stock)); message.textContent = 'القطعة في السلة.'; } }),
    message,
    await reviewsList(id));
}
