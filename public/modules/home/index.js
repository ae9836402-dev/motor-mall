// الرئيسية: تعرض الأقسام التي تسجلها الموديولات في home:sections، ولا تعرف شيئًا عنها.
import { el, page } from '../../core/dom.js';
import { safely } from '../../core/safe.js';

async function view(ctx) {
  const sections = await Promise.all(ctx.slot('home:sections').map(async (s) => {
    return safely(() => s.render(ctx), null, 6000); // قسم معطل أو معلق لا يوقف الصفحة
  }));
  const filled = sections.filter(Boolean);
  return page(ctx.site.name[ctx.lang], ctx.site.tagline[ctx.lang],
    ...(filled.length ? filled : [el('p', { className: 'card', textContent: ctx.t('home.empty') })]));
}

export default {
  id: 'home',
  routes: { '/': view },
  nav: [{ path: '/', label: 'home.title', order: 1 }],
  strings: {
    ar: { title: 'الرئيسية', empty: 'لسه مفيش أقسام معروضة.' },
    en: { title: 'Home', empty: 'No sections yet.' },
  },
};
