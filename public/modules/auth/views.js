import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import * as service from './service.js';
import { checkSignup } from './logic.js';
import { form } from './form.js';

const link = (t, path, key) => el('p', {}, el('a', { href: `#${path}`, textContent: t(`auth.${key}`) }));
const screen = (t, title, ...content) => page(t(`auth.${title}`), t(`auth.${title}Intro`), ...content);

// كل صفحات الحساب محتاجة Firebase؛ لو مش مظبوط تظهر رسالة هنا بس.
const needsFirebase = (title, view) => async ({ t }) => {
  const fb = await getFirebase();
  return fb ? view(t, fb) : screen(t, title, el('p', { className: 'card', textContent: t('auth.off') }));
};
const go = (path) => { location.hash = path; };

export const login = needsFirebase('login', (t, fb) => screen(t, 'login',
  form(t, [['email', 'email'], ['password', 'password']], 'auth.login', async (d) => { await service.signIn(fb, d); go('/account'); }),
  link(t, '/register', 'register'), link(t, '/reset', 'reset')));

export const register = needsFirebase('register', (t, fb) => screen(t, 'register',
  form(t, [['name', 'text'], ['email', 'email'], ['phone', 'tel'], ['password', 'password']], 'auth.register', async (d) => {
    const problem = checkSignup(d);
    if (problem) return t(`auth.${problem}`);
    await service.signUp(fb, d);
    go('/account');
  }),
  link(t, '/login', 'login')));

export const reset = needsFirebase('reset', (t, fb) => screen(t, 'reset',
  form(t, [['email', 'email']], 'auth.send', async (d) => { await service.resetPassword(fb, d.email); return t('auth.sent'); }),
  link(t, '/login', 'login')));

export const account = needsFirebase('account', async (t, fb) => {
  const user = await service.currentUser(fb);
  if (!user) return screen(t, 'account', link(t, '/login', 'login'), link(t, '/register', 'register'));
  // لو قراءة البيانات وقعت لا نعرض نموذج فاضي يمسح المحفوظ، والخروج يفضل متاح.
  let profile, readable = true;
  try { profile = await service.readProfile(fb, user.uid); }
  catch (error) { console.error(error); readable = false; }
  return screen(t, 'account',
    el('p', { textContent: user.email }),
    readable
      ? form(t, [['name', 'text', profile?.name], ['phone', 'tel', profile?.phone]], 'auth.save', async (d) => {
        const problem = checkSignup({ ...d, email: user.email, password: '********' });
        if (problem) return t(`auth.${problem}`);
        await service.saveProfile(fb, user.uid, d);
        return t('auth.saved');
      })
      : el('p', { className: 'card', textContent: t('auth.errNetwork') }),
    el('button', { type: 'button', textContent: t('auth.logout'), onclick: async () => {
      try { await service.signOut(fb); go('/login'); } catch (error) { console.error(error); }
    } }));
});
