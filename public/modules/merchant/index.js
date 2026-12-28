// لوحة التاجر: تعرض التبويبات اللي الموديولات مسجلاها في store:manage، ومتعرفش عنها حاجة.
import { el, page, card, param } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { safely } from '../../core/safe.js';
import { words } from '../../core/i18n.js';

async function view(ctx) {
  const { t } = ctx;
  const head = (...content) => page(t('merchant.title'), t('merchant.intro'), ...content);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return head(el('a', { className: 'btn', href: '#/login', textContent: t('merchant.login') }));
  const approved = await safely(async () => (await fb.store.getDoc(fb.store.doc(fb.db, 'kyc', user.uid))).data()?.status === 'approved', false);
  if (!approved) return head(card(t('merchant.verify')), el('a', { className: 'btn', href: '#/sell', textContent: t('merchant.go') }));
  const stores = (await ctx.slot('stores:source')[0]?.mine(fb, user.uid)) ?? [];
  const all = ctx.slot('store:manage').filter((x) => x.label);
  const shown = await Promise.all(all.map((x) => (x.visible ? safely(() => x.visible(fb, user.uid), false) : true)));
  const tabs = all.filter((_, i) => shown[i]);
  const body = el('div', {});
  let turn = 0;
  const chosen = stores.find((s) => s.id === param('store')) ?? (stores.length === 1 ? stores[0] : null);
  const pick = el('select', { 'aria-label': t('merchant.store') }, el('option', { value: '', textContent: t('merchant.all') }), ...stores.map((s) => el('option', { value: s.id, textContent: s.name })));
  pick.value = chosen?.id ?? '';
  const scoped = Object.create(ctx);
  let current;
  const open = async (tab, button) => {
    current = [tab, button];
    scoped.storeId = pick.value;
    const mine = ++turn;
    for (const b of bar.children) b.setAttribute('aria-selected', String(b === button));
    body.replaceChildren();
    const content = await safely(() => tab.render(scoped, fb, user.uid, stores), card(t('failed')), 15000);
    if (mine === turn) body.replaceChildren(content ?? card(t('merchant.empty')));
  };
  const bar = el('div', { className: 'tabs', role: 'tablist' }, ...tabs.map((tab) => el('button', { type: 'button', role: 'tab', textContent: t(tab.label), onclick: (e) => open(tab, e.target) })));
  const start = Math.max(0, tabs.findIndex((x) => x.label.startsWith(`${param('tab')}.`)));
  pick.onchange = () => current && open(...current);
  if (tabs.length) open(tabs[start], bar.children[start]);
  return head(el('p', {}, el('a', { href: '#/my-store', textContent: t('merchant.stores') })), stores.length > 1 ? pick : null, bar, body);
}

export default {
  id: 'merchant',
  requires: ['auth', 'stores'],
  routes: { '/merchant': view },
  nav: [{ path: '/merchant', label: 'merchant.title', order: 65 }],
  slots: { 'dashboard:present': [true] },
  strings: words({ title: ['لوحة التاجر', 'Seller dashboard'], intro: ['كل شغلك في مكان واحد.', 'Everything in one place.'], login: ['ادخل لحسابك', 'Log in'], verify: ['اللوحة للتجار المعتمدين.', 'For verified sellers.'], go: ['قدّم كتاجر', 'Apply'], empty: ['مفيش بيانات لسه.', 'Nothing yet.'], stores: ['بيانات متاجرك', 'Your stores'], store: ['المتجر', 'Store'], all: ['كل المتاجر', 'All stores'] }),
};
