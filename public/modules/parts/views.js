import { limits } from './data.js';
import { subName } from '../../core/subs.js';
import { el, page, card, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import * as data from './data.js';
import { filterParts } from './logic.js';
import { carPicker, years, condSelect, labels, conditions, fitText } from '../../core/cars.js';

const src = (key) => `/api/image?key=${key}`;
export const tile = (t, p) => el('a', { className: 'card', href: `#/part?id=${p.id}` },
  p.images?.[0] && el('img', { className: 'proof', src: src(p.images[0]), alt: p.title, loading: 'lazy' }),
  el('strong', { textContent: p.title }), el('p', { textContent: `${p.price} ${t('parts.egp')}${p.stock ? '' : ` · ${t('parts.out')}`}` }));
export const load = async () => { const fb = await getFirebase(); return fb ? data.visible(fb) : []; };

export async function list(ctx) {
  const { t, lang } = ctx;
  const parts = await load();
  const fbase = await getFirebase();
  const size = fbase ? (await limits(fbase)).pageSize || 12 : 12;
  let shown = size;
  const top = (await Promise.all(ctx.slot('parts:top').map((s) => safely(() => s.render(ctx), null)))).filter(Boolean);
  const moreButton = el('button', { type: 'button', className: 'btn', textContent: t('parts.more'), onclick: () => { shown += size; draw(); } });
  const cars = (await ctx.slot('cars:source')[0]?.load()) ?? [];
  const { make, model } = carPicker(cars, lang, { make: param('make') ?? '', model: param('model') ?? '' });
  const year = years(labels(lang).year, param('year'));
  const cond = condSelect(lang, param('cond') ?? '');
  const q = el('input', { type: 'search', placeholder: t('parts.search'), 'aria-label': t('parts.search') });
  const sort = el('select', { 'aria-label': t('parts.sort') }, ...['', 'cheap', 'costly'].map((v) => el('option', { value: v, textContent: t(`parts.sort${v}`) })));
  const count = el('p', {}), out = el('div', { className: 'grid' });
  const cat = param('cat') ?? '';
  q.value = param('q') ?? '';
  const draw = () => {
    const found = filterParts(parts, { q: q.value, cat, sort: sort.value, make: make.value, model: model.value, year: year.value, cond: cond.value });
    count.textContent = `${t('parts.results')} ${found.length}`;
    moreButton.hidden = found.length <= shown;
    out.replaceChildren(...(found.length ? found.slice(0, shown).map((p) => tile(t, p)) : [card(t('parts.none'))]));
  };
  const reset = () => { shown = size; draw(); };
  q.oninput = reset; sort.onchange = reset; draw();
  for (const s of [make, model, year, cond]) s.addEventListener('change', reset);
  return page(t('parts.title'), t('parts.intro'), ...top, el('div', { className: 'filters' }, q, make, model, year, cond, sort, cat && el('a', { href: '#/parts', textContent: t('parts.clear') })), count, out, moreButton);
}

export async function show(ctx) {
  const fb = await getFirebase();
  const part = fb && param('id') ? await data.one(fb, param('id')) : null;
  if (!part) return page(ctx.t('notFound'), ctx.t('notFoundHint'));
  return page(part.title, subName(part.sub, ctx.lang),
    el('div', { className: 'grid' }, ...part.images.map((k) => el('a', { href: src(k), target: '_blank', rel: 'noopener' }, el('img', { className: 'proof', src: src(k), alt: part.title })))),
    el('h2', { textContent: `${part.price} ${ctx.t('parts.egp')}` }),
    el('p', { textContent: part.stock ? `${ctx.t('parts.available')} ${part.stock}` : ctx.t('parts.out') }),
    part.deliveryDays ? el('p', { textContent: `${ctx.t('parts.delivery')}: ${part.deliveryDays}` }) : null,
    part.condition ? el('p', {}, `${labels(ctx.lang).cond}: ${conditions[part.condition]?.[ctx.lang === 'en' ? 1 : 0] ?? ''}`) : null,
    part.fits?.length ? el('ul', {}, ...part.fits.map((f) => el('li', { textContent: fitText(f, ctx.lang) }))) : null,
    part.returnDays === undefined ? null : el('p', { textContent: part.returnDays ? `${ctx.lang === 'en' ? 'Return window (days):' : 'مدة المرتجع (يوم):'} ${part.returnDays}` : ctx.lang === 'en' ? 'No returns' : 'بدون مرتجع' }),
    part.side || part.axle ? el('p', { textContent: [part.side, part.axle].filter(Boolean).map((v) => t(`parts.${v}`)).join(' · ') }) : null,
    card(part.description),
    ...(part.stock && part.active ? await Promise.all(ctx.slot('part:actions').map((s) => safely(() => s.render(ctx, param('id'), part), null))) : []).filter(Boolean),
    ...(await Promise.all(ctx.slot('part:sections').map((s) => safely(() => s.render(ctx, param('id'), part), null)))).filter(Boolean),
    el('a', { className: 'btn', href: `#/store?id=${part.storeId}`, textContent: ctx.t('parts.store') }));
}
