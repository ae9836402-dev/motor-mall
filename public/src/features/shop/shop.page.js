// صفحة متجر التاجر
import { el } from '../../shared/dom.js';
import { getOne, list } from '../../shared/db.js';

export async function shopPage(id) {
  const [store, parts] = await Promise.all([getOne('stores', id), list('parts', 'published', true)]);
  const own = parts.filter((p) => p.storeId === id);
  return el('div', { className: 'block' },
    el('h1', { textContent: store.name }),
    el('ul', { className: 'rows' }, ...(own.length
      ? own.map((p) => el('li', {}, el('a', { href: `#/part/${p.id}`, textContent: `${p.name}: ${p.price} جنيه` })))
      : [el('li', { textContent: 'مفيش قطع معروضة دلوقتي.' })])));
}
