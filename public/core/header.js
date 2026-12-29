// الشريط العلوي. الموديولات تسجل: nav (روابط رئيسية)، header:icons (أيقونات)، account:menu (قائمة الحساب).
import { el } from './dom.js';
import { safely } from './safe.js';
import { getFirebase } from './firebase.js';
import { currentUser } from './session.js';
import { saveLang } from './i18n.js';

const theme = () => document.documentElement.dataset.theme === 'dark';
export function applyTheme(value) {
  let saved = value;
  try { if (value) localStorage.setItem('theme', value); else saved = localStorage.getItem('theme'); } catch { /* التخزين مقفول */ }
  document.documentElement.dataset.theme = saved === 'dark' ? 'dark' : 'light';
}

export function createHeader({ ctx, nav, lang, site }) {
  const { t } = ctx;
  const L = (ar, en) => (lang === 'ar' ? ar : en);
  applyTheme();
  const links = nav.map((n) => Object.assign(el('a', { href: `#${n.path}`, textContent: t(n.label) }), { needsUser: n.auth }));
  const menuNav = el('nav', { className: 'mainnav' }, ...links);
  const icons = el('div', { className: 'icons' });
  const account = el('div', { className: 'account' });
  const themeButton = el('button', { type: 'button', className: 'icon', textContent: theme() ? '☀' : '☾', 'aria-label': L('الوضع الداكن', 'Dark mode'), onclick: () => { applyTheme(theme() ? 'light' : 'dark'); themeButton.textContent = theme() ? '☀' : '☾'; } });
  const langButton = el('button', { type: 'button', className: 'icon', textContent: lang === 'ar' ? 'EN' : 'ع', 'aria-label': t('lang'), onclick: () => { saveLang(lang === 'ar' ? 'en' : 'ar'); location.reload(); } });
  const burger = el('button', { type: 'button', className: 'icon burger', textContent: '☰', 'aria-label': L('القائمة', 'Menu'), 'aria-expanded': 'false', onclick: () => { const open = menuNav.classList.toggle('open'); burger.setAttribute('aria-expanded', String(open)); } });
  const node = el('header', { className: 'bar' }, el('a', { href: '#/', className: 'brand' }, el('img', { src: '/logo.png', alt: '', width: 36, height: 36 }), el('span', { textContent: site.name[lang] })),
    menuNav, el('div', { className: 'tools' }, themeButton, langButton, icons, account, burger));
  // تقفيل القوائم المفتوحة بالضغط برا أو بـ Escape.
  const closeAll = (except) => node.querySelectorAll('details[open]').forEach((d) => { if (d !== except) d.open = false; });
  document.addEventListener('click', (e) => closeAll(e.target.closest?.('details')));
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeAll(); menuNav.classList.remove('open'); } });

  let turn = 0;
  let saved = { uid: '', at: 0, menu: [] };
  async function refresh(path) {
    const mine = ++turn;
    closeAll(); menuNav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false');
    links.forEach((a) => a.toggleAttribute('aria-current', a.hash === (path === '/' ? '#/' : `#${path}`)));
    const fb = await safely(() => getFirebase(), null);
    const user = fb ? await safely(() => currentUser(fb), null) : null;
    links.forEach((a) => { a.hidden = !!a.needsUser && !user; });
    const shown = (await Promise.all(ctx.slot('header:icons').map((s) => safely(() => s.render(ctx, fb, user), null, 5000)))).filter(Boolean);
    let menu = [];
    if (user && saved.uid === user.uid && Date.now() - saved.at < 300000) menu = saved.menu;
    else if (user) {
      const items = ctx.slot('account:menu');
      const allowed = await Promise.all(items.map((i) => (i.visible ? safely(() => i.visible(fb, user), false, 5000) : true)));
      menu = items.filter((_, i) => allowed[i]);
      saved = { uid: user.uid, at: Date.now(), menu };
    }
    if (mine !== turn) return;
    icons.replaceChildren(...shown);
    if (!user) return void account.replaceChildren(el('a', { href: '#/login', textContent: L('تسجيل الدخول', 'Log in') }), el('a', { href: '#/register', className: 'btn', textContent: L('تسجيل', 'Sign up') }));
    const name = user.displayName || user.email?.split('@')[0] || L('حسابي', 'Account');
    account.replaceChildren(el('details', { className: 'drop' }, el('summary', {}, el('b', { className: 'avatar', textContent: name[0].toUpperCase() }), el('span', { textContent: name })),
      el('div', { className: 'panel' }, ...menu.map((i) => el('a', { href: `#${i.path}`, textContent: t(i.label) })),
        el('button', { type: 'button', textContent: L('تسجيل الخروج', 'Log out'), onclick: async () => { await fb.auth.signOut(fb.authInstance); location.hash = '#/'; location.reload(); } }))));
  }
  return { node, refresh };
}
