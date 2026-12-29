import { el, page, card, field, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';
import { settingsForm, designForm } from './forms.js';
import * as data from './data.js';

const picture = (key, className, alt) => (key ? el('img', { className, src: `/api/image?key=${key}`, alt }) : null);

export async function list(ctx) {
  const { t } = ctx;
  const fb = await getFirebase();
  const featured = ((fb ? await safely(() => ctx.slot('stores:featured')[0]?.ids(fb), []) : [])) ?? [];
  const stores = (fb ? await data.all(fb) : []).filter((s) => !s.paused).sort((a, b) => featured.includes(b.id) - featured.includes(a.id));
  return page(t('stores.title'), t('stores.intro'), stores.length
    ? el('div', { className: 'grid' }, ...stores.map((s) => el('a', { className: 'card', href: `#/store?id=${s.id}` }, picture(s.logo, 'logo', s.name),
      el('strong', { textContent: `${featured.includes(s.id) ? '★ ' : ''}${s.name}` }), el('p', { textContent: s.tagline || s.about }))))
    : card(t('stores.none')));
}

export async function show(ctx) {
  const { t } = ctx;
  const fb = await getFirebase();
  const id = param('id');
  const store = fb && id ? await data.one(fb, id) : null;
  if (!store) return page(t('notFound'), t('notFoundHint'));
  if (store.paused) return page(store.name, t('stores.pausedNow'));
  for (const hook of ctx.slot('store:view')) safely(() => hook.record(fb, id, store), null);
  const extra = await Promise.all(ctx.slot('store:sections').map((s) => safely(() => s.render(ctx, id, store), null)));
  const share = el('button', { type: 'button', textContent: t('stores.share'), onclick: async () => {
    const url = `${location.origin}/store/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: store.name, url });
      else { await navigator.clipboard.writeText(url); share.textContent = t('stores.copied'); }
    } catch { share.textContent = url; }
  } });
  const info = (title, text) => (text ? el('div', { className: 'card' }, el('strong', { textContent: title }), el('p', { textContent: text })) : null);
  const view = page(store.name, store.tagline || store.about, store.banner ? el('p', { className: 'announce', textContent: store.banner }) : null,
    picture(store.cover, 'cover', store.name), picture(store.logo, 'logo', store.name), share,
    info(t('stores.about'), store.tagline ? store.about : ''), info(t('stores.location'), [store.governorate, store.city].filter(Boolean).join(' · ')),
    info(t('stores.policy'), store.policy), info(t('stores.returnPolicy'), store.returnPolicy), ...extra.filter(Boolean));
  view.className = `store theme-${store.theme || 'showroom'} layout-${store.layout || 'three'}`;
  return view;
}

export async function manage({ t }) {
  location.replace('#/merchant');
  return page(t('stores.mine'), t('stores.mineIntro'), el('a', { className: 'btn', href: '#/merchant', textContent: t('stores.mine') }));
}

// تبويبات «متجري»
const current = (stores, id) => stores.find((s) => s.id === id);
export async function settingsTab(ctx, fb, uid, stores) {
  const store = current(stores, ctx.storeId);
  if (!store) return card(ctx.t('stores.first'));
  const categories = (await ctx.slot('categories:source')[0]?.load()) ?? [];
  return settingsForm(ctx, fb, store, categories);
}
export async function designTab(ctx, fb, uid, stores) {
  const store = current(stores, ctx.storeId);
  return store ? designForm(ctx, fb, store) : card(ctx.t('stores.first'));
}

export async function policy({ t }, partId, part) {
  const fb = await getFirebase();
  const store = await data.one(fb, part.storeId);
  const settings = (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data() ?? {};
  return el('div', { className: 'card' }, el('strong', { textContent: t('stores.policy') }), el('p', { textContent: store?.policy ?? '' }),
    settings.returnsOn === false ? null : el('p', { textContent: t('stores.perPart') }));
}
