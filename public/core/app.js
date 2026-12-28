import { site } from '../config/site.js';
import { modules } from '../config/modules.js';
import { loadModules, compose } from './registry.js';
import { startRouter } from './router.js';
import { createI18n, readLang, saveLang } from './i18n.js';
import { el, page } from './dom.js';

const { active, skipped } = await loadModules(modules, (id) => import(`../modules/${id}/index.js`));
const { routes, nav, slots, strings, errors } = compose(active);
skipped.forEach((s) => console.warn(`[module ${s.id}] ${s.reason}`));
errors.forEach((e) => console.warn(e));

const lang = readLang(site.defaultLang);
const t = createI18n(strings, lang);
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
document.title = site.name[lang];

const ctx = { t, lang, site, slot: (name) => slots[name] ?? [] };
const links = nav.map((n) => el('a', { href: `#${n.path}`, textContent: t(n.label) }));
const langButton = el('button', { type: 'button', textContent: t('lang'), onclick: () => { saveLang(lang === 'ar' ? 'en' : 'ar'); location.reload(); } });
const outlet = el('main', { id: 'main', tabIndex: -1 });

document.body.replaceChildren(
  el('a', { href: '#main', className: 'skip', textContent: t('skip'), onclick: (e) => { e.preventDefault(); outlet.focus(); } }),
  el('header', { className: 'bar' }, el('a', { href: '#/', className: 'brand' }, el('img', { src: '/logo.png', alt: '', width: 36, height: 36 }), site.name[lang]), el('nav', {}, ...links), el('a', { href: '#/parts', className: 'btn', textContent: lang === 'ar' ? 'دوّر على قطعة' : 'Find a part' }), langButton),
  outlet,
  el('footer', {}, el('nav', { className: 'filters' }, ...(slots.footer ?? []).map((l) => el('a', { href: `#${l.path}`, textContent: t(l.label) }))), el('p', { textContent: site.tagline[lang] })),
);

const message = (title, hint) => page(t(title), t(hint), el('a', { href: '#/', className: 'btn', textContent: t('home') }));
startRouter({
  routes, outlet, ctx, guards: slots.guard,
  notFound: () => message('notFound', 'notFoundHint'),
  failed: () => message('failed', 'failedHint'),
  onChange: (path) => {
    links.forEach((a) => a.toggleAttribute('aria-current', a.hash === (path === '/' ? '#/' : `#${path}`)));
    document.body.dataset.route = path;
    scrollTo(0, 0);
  },
});
