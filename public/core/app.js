import { site } from '../config/site.js';
import { modules } from '../config/modules.js';
import { loadModules, compose } from './registry.js';
import { startRouter } from './router.js';
import { createI18n, readLang } from './i18n.js';
import { el, page } from './dom.js';
import { createHeader } from './header.js';

const { active, skipped } = await loadModules(modules, (id) => import(`../modules/${id}/index.js`));
const { routes, nav, slots, strings, errors } = compose(active);
skipped.forEach((s) => console.warn(`[module ${s.id}] ${s.reason}`));
errors.forEach((e) => console.warn(e));

const lang = readLang(site.defaultLang);
const t = createI18n(strings, lang);
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
if (location.pathname === '/') document.title = `${site.name[lang]} | ${site.tagline[lang]}`;

const ctx = { t, lang, site, slot: (name) => slots[name] ?? [] };
const outlet = el('main', { id: 'main', tabIndex: -1 });
const header = createHeader({ ctx, nav, lang, site });
document.body.replaceChildren(
  el('a', { href: '#main', className: 'skip', textContent: t('skip'), onclick: (e) => { e.preventDefault(); outlet.focus(); } }),
  header.node,
  outlet,
  el('footer', {}, el('nav', { className: 'filters' }, ...(slots.footer ?? []).map((l) => el('a', { href: `#${l.path}`, textContent: t(l.label) })), el('a', { href: '/faq', textContent: lang === 'ar' ? 'الأسئلة الشائعة' : 'FAQ' })), el('p', { textContent: site.tagline[lang] })),
);

const message = (title, hint) => page(t(title), t(hint), el('a', { href: '#/', className: 'btn', textContent: t('home') }));
startRouter({
  routes, outlet, ctx, guards: slots.guard,
  notFound: () => message('notFound', 'notFoundHint'),
  failed: () => message('failed', 'failedHint'),
  onChange: (path) => {
    // بعد التنقل من رابط حقيقي نرجع العنوان للأصل، ونحدّث اسم الصفحة.
    if (location.hash && location.pathname !== '/') history.replaceState(null, '', `/${location.hash}`);
    const title = path === '/' ? site.tagline[lang] : outlet.querySelector('h1')?.textContent;
    if (title) document.title = `${title} | ${site.name[lang]}`;
    header.refresh(path);
    document.body.dataset.route = path;
    scrollTo(0, 0);
  },
});
