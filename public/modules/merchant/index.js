// «متجري»: اختيار المتجر والتبويبات اللي الموديولات مسجلاها في store:manage.
import { el, page, card, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';
import { isSeller } from '../../core/seller.js';

async function view(ctx) {
  const { t } = ctx;
  const head = (...content) => page(t('merchant.title'), t('merchant.intro'), ...content);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return head(el('a', { className: 'btn', href: '#/login', textContent: t('merchant.login') }));
  if (!(await isSeller(fb, user.uid))) return head(card(t('merchant.verify')), el('a', { className: 'btn', href: '#/sell', textContent: t('merchant.go') }));
  const stores = (await ctx.slot('stores:source')[0]?.mine(fb, user.uid)) ?? [];
  const max = (await safely(async () => (await fb.store.getDoc(fb.store.doc(fb.db, 'settings', 'limits'))).data()?.maxStores, null)) ?? 5;
  const body = el('div', {});
  const scoped = Object.create(ctx);
  const store = stores.find((s) => s.id === param('store')) ?? stores[0];
  scoped.storeId = store?.id ?? '';

  const createStore = () => {
    const free = Array.from({ length: max }, (_, i) => `${user.uid}_${i + 1}`).find((id) => !stores.some((s) => s.id === id));
    const make = ctx.slot('stores:source')[0]?.createForm;
    if (free && make) safely(async () => body.replaceChildren(await make(ctx, fb, free, user.uid)), null);
  };
  const pick = el('select', { 'aria-label': t('merchant.store'), onchange: () => { location.hash = `#/merchant?store=${pick.value}`; } }, ...stores.map((s) => el('option', { value: s.id, textContent: s.name })));
  pick.value = scoped.storeId;
  const top = el('div', { className: 'storebar' }, stores.length ? pick : null,
    stores.length < max ? el('button', { type: 'button', textContent: `+ ${t('merchant.add')} (${stores.length}/${max})`, onclick: createStore }) : null,
    store ? el('a', { className: 'btn', href: `#/store?id=${store.id}`, textContent: t('merchant.view') }) : null);

  const all = ctx.slot('store:manage').filter((x) => x.label);
  const shown = await Promise.all(all.map((x) => (x.visible ? safely(() => x.visible(fb, user.uid), false) : true)));
  const tabs = all.filter((_, i) => shown[i]);
  let turn = 0;
  const open = async (tab, button) => {
    const mine = ++turn;
    for (const b of bar.children) b.setAttribute('aria-selected', String(b === button));
    body.replaceChildren(card('…'));
    const content = await safely(() => tab.render(scoped, fb, user.uid, stores), card(t('failed')), 15000);
    if (mine === turn) body.replaceChildren(content ?? card(t('merchant.empty')));
  };
  const bar = el('div', { className: 'tabs', role: 'tablist' }, ...tabs.map((tab) => {
    const button = el('button', { type: 'button', role: 'tab', textContent: t(tab.label), onclick: () => open(tab, button) });
    if (tab.badge) safely(() => tab.badge(fb, user.uid, scoped.storeId), 0).then((n) => { if (n) button.append(el('b', { className: 'count', textContent: n })); });
    return button;
  }));
  const start = Math.max(0, tabs.findIndex((x) => x.label === param('tab') || x.label.startsWith(`${param('tab')}.`)));
  if (!stores.length) createStore();
  else if (tabs.length) open(tabs[start], bar.children[start]);
  return head(top, bar, body);
}

export default {
  id: 'merchant',
  requires: ['auth', 'stores'],
  routes: { '/merchant': view },
  slots: { 'dashboard:present': [true], 'account:menu': [{ order: 20, path: '/merchant', label: 'merchant.title', visible: (fb, user) => isSeller(fb, user.uid) }] },
  strings: words({ title: ['متجري', 'My store'], intro: ['كل شغل متجرك في مكان واحد.', 'Everything for your store.'], login: ['ادخل لحسابك', 'Log in'], verify: ['الصفحة للتجار المعتمدين.', 'For verified sellers.'], go: ['قدّم كتاجر', 'Apply'], empty: ['مفيش بيانات لسه.', 'Nothing yet.'], add: ['إضافة متجر', 'Add store'], view: ['عرض متجري', 'View my store'], store: ['المتجر', 'Store'] }),
};
