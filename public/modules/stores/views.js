import { el, page, card, field, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { safely } from '../../core/safe.js';
import { uploadImage } from './image.js';
import * as data from './data.js';

export async function list({ t }) {
  const fb = await getFirebase();
  const stores = fb ? await data.all(fb) : [];
  return page(t('stores.title'), t('stores.intro'), stores.length
    ? el('div', { className: 'grid' }, ...stores.map((s) => el('a', { className: 'card', href: `#/store?id=${s.id}` }, el('strong', { textContent: s.name }), el('p', { textContent: s.about }))))
    : card(t('stores.none')));
}

export async function show(ctx) {
  const fb = await getFirebase();
  const id = param('id');
  const store = fb && id ? await data.one(fb, id) : null;
  if (!store) return page(ctx.t('notFound'), ctx.t('notFoundHint'));
  const extra = await Promise.all(ctx.slot('store:sections').map((s) => safely(() => s.render(ctx, id), null)));
  const picture = (key, className) => key && el('img', { className, src: `/api/image?key=${key}`, alt: store.name });
  const share = el('button', { type: 'button', textContent: ctx.t('stores.share'), onclick: async () => {
    const url = `${location.origin}/store/${id}`;
    try {
      if (navigator.share) await navigator.share({ title: store.name, url });
      else { await navigator.clipboard.writeText(url); share.textContent = ctx.t('stores.copied'); }
    } catch { share.textContent = url; }
  } });
  const view = page(store.name, store.about, share, picture(store.cover, 'cover'), picture(store.logo, 'logo'), el('div', { className: 'card' }, el('strong', { textContent: ctx.t('stores.policy') }), el('p', { textContent: store.policy })), ...extra.filter(Boolean));
  view.className = `store theme-${store.theme ?? 'showroom'}`;
  return view;
}

function editor(t, fb, id, ownerId, store) {
  const name = el('input', { required: true, maxLength: 60, value: store?.name ?? '' });
  const about = el('textarea', { maxLength: 500, value: store?.about ?? '' });
  const policy = el('textarea', { required: true, maxLength: 1000, value: store?.policy ?? '' });
  const logo = el('input', { type: 'file', accept: 'image/jpeg,image/png' });
  const cover = el('input', { type: 'file', accept: 'image/jpeg,image/png' });
  const theme = el('select', {}, ...['showroom', 'garage', 'racing', 'blueprint', 'road', 'steel'].map((v) => el('option', { value: v, textContent: t(`stores.${v}`) })));
  theme.value = store?.theme ?? 'showroom';
  if (!theme.value) theme.value = 'showroom';
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' }, field(t('stores.name'), name), field(t('stores.about'), about), field(t('stores.policy'), policy), field(t('stores.logo'), logo), field(t('stores.cover'), cover), field(t('stores.theme'), theme),
    el('button', { type: 'submit', className: 'btn', textContent: t(store ? 'stores.save' : 'stores.create') }), note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    try {
      const pick = async (input, old) => (input.files[0] ? uploadImage(fb, input.files[0]) : old ?? '');
      const images = { logo: await pick(logo, store?.logo), cover: await pick(cover, store?.cover) };
      await data.save(fb, id, { ...images, theme: theme.value, ownerId, name: name.value.trim(), about: about.value.trim(), policy: policy.value.trim() }); note.textContent = t('stores.saved'); }
    catch (error) { console.error(error); note.textContent = t('stores.denied'); }
  });
  return form;
}

export async function manage(ctx) {
  const { t } = ctx;
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  const verified = user && (await fb.store.getDoc(fb.store.doc(fb.db, 'kyc', user.uid))).data()?.status === 'approved';
  if (!verified) return page(t('stores.mine'), t('stores.mineIntro'), card(t('stores.needVerify')), el('a', { className: 'btn', href: user ? '#/sell' : '#/login', textContent: t('stores.go') }));
  const stores = await data.mine(fb, user.uid);
  const free = [1, 2, 3, 4, 5].map((n) => `${user.uid}_${n}`).find((id) => !stores.some((s) => s.id === id));
  const extra = stores.length && !ctx.slot('dashboard:present').length ? await Promise.all(ctx.slot('store:manage').map((s) => safely(() => s.render(ctx, fb, user.uid, stores), card(t('failed'))))) : [];
  return page(t('stores.mine'), t('stores.mineIntro'), ...extra,
    ...stores.map((s) => el('details', {}, el('summary', { textContent: s.name }), editor(t, fb, s.id, user.uid, s))),
    free && el('details', { open: !stores.length }, el('summary', { textContent: t('stores.create') }), editor(t, fb, free, user.uid)));
}

export async function policy({ t }, partId, part) {
  const fb = await getFirebase();
  const store = await data.one(fb, part.storeId);
  const settings = (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'app'))).data() ?? {};
  return el('div', { className: 'card' }, el('strong', { textContent: t('stores.policy') }), el('p', { textContent: store?.policy ?? '' }),
    settings.returnsOn === false ? null : el('p', { textContent: t('stores.perPart') }));
}
