// الرئيسية: البحث عن قطعة
import { adsBlock } from '../content/content.js';
import { el } from '../../shared/dom.js';
import { site } from '../../config/site.js';
import { list } from '../../shared/db.js';
import { isConfigured } from '../../shared/firebase.js';
import { loadCatalog } from '../search/catalog.data.js';
import { matches } from '../search/search.logic.js';

export async function homePage() {
  const hero = el('section', { className: 'hero' }, el('h1', { textContent: site.tagline }));
  if (!isConfigured()) return el('div', {}, hero, el('p', { className: 'block', textContent: 'أضف إعدادات Firebase علشان القطع تظهر.' }));
  const [catalog, parts, stores] = await Promise.all(
    [loadCatalog(), list('parts', 'published', true), list('stores', 'status', 'approved')]);
  const select = (label, options) => el('select', { ariaLabel: label },
    el('option', { value: '', textContent: label }),
    ...options.map((o) => el('option', { value: o.id, textContent: o.name })));
  const controls = {
    modelId: select('كل العربيات', catalog.models),
    year: el('input', { type: 'number', placeholder: 'سنة الصنع' }),
    categoryId: select('كل الأقسام', catalog.categories),
    conditionId: select('كل الحالات', catalog.conditions),
    text: el('input', { type: 'search', placeholder: 'اسم أو رقم القطعة' }),
  };
  const results = el('ul', { className: 'rows' });
  const show = () => {
    const query = Object.fromEntries(Object.entries(controls).map(([k, c]) => [k, c.value]));
    query.year = Number(query.year) || null;
    const found = parts.filter((p) => stores.some((s) => s.id === p.storeId) && matches(p, query));
    results.replaceChildren(...(found.length ? found.map((p) => el('li', {},
      el('a', { href: `#/part/${p.id}`, textContent: `${p.name}: ${p.price} جنيه، ${stores.find((s) => s.id === p.storeId).name}` })))
      : [el('li', { textContent: 'مفيش قطع مطابقة. جرّب تشيل فلتر.' })]));
  };
  const filters = el('div', { className: 'form', oninput: show }, ...Object.values(controls));
  show();
  return el('div', {}, hero, await adsBlock(), filters, el('section', { className: 'block' }, results));
}
