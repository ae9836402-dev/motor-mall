import { el, page, card, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import * as data from './data.js';
import { filterParts } from './logic.js';

const src = (key) => `/api/image?key=${key}`;
export const tile = (t, p) => el('a', { className: 'card', href: `#/part?id=${p.id}` },
  p.images?.[0] && el('img', { className: 'proof', src: src(p.images[0]), alt: p.title, loading: 'lazy' }),
  el('strong', { textContent: p.title }), el('p', { textContent: `${p.price} ${t('parts.egp')}${p.stock ? '' : ` · ${t('parts.out')}`}` }));
export const load = async () => { const fb = await getFirebase(); return fb ? data.visible(fb) : []; };

export async function list({ t }) {
  const parts = await load();
  const q = el('input', { type: 'search', placeholder: t('parts.search'), 'aria-label': t('parts.search') });
  const sort = el('select', { 'aria-label': t('parts.sort') }, ...['', 'cheap', 'costly'].map((v) => el('option', { value: v, textContent: t(`parts.sort${v}`) })));
  const count = el('p', {}), out = el('div', { className: 'grid' });
  const cat = param('cat') ?? '';
  const draw = () => {
    const found = filterParts(parts, { q: q.value, cat, sort: sort.value });
    count.textContent = `${t('parts.results')} ${found.length}`;
    out.replaceChildren(...(found.length ? found.map((p) => tile(t, p)) : [card(t('parts.none'))]));
  };
  q.oninput = draw; sort.onchange = draw; draw();
  return page(t('parts.title'), t('parts.intro'), el('div', { className: 'filters' }, q, sort, cat && el('a', { href: '#/parts', textContent: t('parts.clear') })), count, out);
}

export async function show(ctx) {
  const fb = await getFirebase();
  const part = fb && param('id') ? await data.one(fb, param('id')) : null;
  if (!part) return page(ctx.t('notFound'), ctx.t('notFoundHint'));
  return page(part.title, part.sub,
    el('div', { className: 'grid' }, ...part.images.map((k) => el('a', { href: src(k), target: '_blank', rel: 'noopener' }, el('img', { className: 'proof', src: src(k), alt: part.title })))),
    el('h2', { textContent: `${part.price} ${ctx.t('parts.egp')}` }),
    el('p', { textContent: part.stock ? `${ctx.t('parts.available')} ${part.stock}` : ctx.t('parts.out') }),
    part.deliveryDays ? el('p', { textContent: `${ctx.t('parts.delivery')}: ${part.deliveryDays}` }) : null,
    card(part.description),
    ...(part.stock && part.active ? await Promise.all(ctx.slot('part:actions').map((s) => safely(() => s.render(ctx, param('id'), part), null))) : []).filter(Boolean),
    ...(await Promise.all(ctx.slot('part:sections').map((s) => safely(() => s.render(ctx, param('id'), part), null)))).filter(Boolean),
    el('a', { className: 'btn', href: `#/store?id=${part.storeId}`, textContent: ctx.t('parts.store') }));
}
