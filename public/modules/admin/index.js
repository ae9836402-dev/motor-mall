// لوحة الأدمن: لا تعرف محتوى التبويبات؛ كل موديول يسجل تبويبه في admin:tabs.
import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser, isAdmin } from '../../core/session.js';
import { safely } from '../../core/safe.js';

async function view(ctx) {
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user || !(await isAdmin(fb, user.uid))) return page(ctx.t('notFound'), ctx.t('notFoundHint'));
  const tabs = await Promise.all(ctx.slot('admin:tabs').map(async (tab) =>
    el('section', {}, el('h2', { textContent: ctx.t(tab.label) }),
      await safely(() => tab.render(ctx, fb), el('p', { className: 'card', textContent: ctx.t('failed') })))));
  return page(ctx.t('admin.title'), ctx.t('admin.intro'), ...tabs);
}

export default {
  id: 'admin',
  routes: { '/admin': view },
  slots: { 'account:menu': [{ order: 90, path: '/admin', label: 'admin.menu', visible: (fb, user) => isAdmin(fb, user.uid) }] },
  strings: {
    ar: { menu: 'الإدارة', title: 'لوحة الإدارة', intro: 'المراجعات والإعدادات.' },
    en: { menu: 'Admin', title: 'Admin', intro: 'Reviews and settings.' },
  },
};
