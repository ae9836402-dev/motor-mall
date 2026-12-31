// شاشات الدخول والتسجيل (زي مول الخدمات): جوجل أو البريد، مشتري أو بائع.
import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { setMyCar } from '../../core/mycar.js';
import * as service from './service.js';
import { checkSignup, errorKey } from './logic.js';
import { account as accountPage } from './account.js';

const go = (path) => { location.hash = path; };
const link = (t, path, key) => el('a', { href: `#${path}`, textContent: t(`auth.${key}`) });
const needsFirebase = (view) => async (ctx) => {
  const fb = await getFirebase();
  return fb ? view(ctx, fb) : page(ctx.t('auth.login'), '', el('p', { className: 'card', textContent: ctx.t('auth.off') }));
};
const shell = (t, title, ...content) => el('div', { className: 'authwrap' }, el('div', { className: 'authcard' },
  el('img', { src: '/logo.png', alt: '', width: 72, height: 72 }), el('h1', { textContent: t(`auth.${title}`) }), el('p', { className: 'sub', textContent: t(`auth.${title}Intro`) }), ...content));

const input = (t, key, type, props = {}) => el('input', { name: key, type, required: true, placeholder: t(`auth.${key}`), 'aria-label': t(`auth.${key}`), ...props });
function password(t, fresh) {
  const field = input(t, 'password', 'password', { autocomplete: fresh ? 'new-password' : 'current-password', ...(fresh && { minLength: 8 }) });
  const eye = el('button', { type: 'button', className: 'eye', textContent: '👁', 'aria-label': t('auth.show'), onclick: () => { field.type = field.type === 'password' ? 'text' : 'password'; } });
  return [field, el('div', { className: 'pass' }, field, eye)];
}
// يمنع الضغط المكرر ويعرض الخطأ جوه الفورم.
function submitting(t, node, button, note, run) {
  node.onsubmit = async (e) => {
    e.preventDefault(); button.disabled = true; note.textContent = '';
    try { note.textContent = (await run()) ?? ''; }
    catch (error) { console.error(error); note.textContent = t(`auth.${errorKey(error)}`); }
    button.disabled = false;
  };
}

// بعد الدخول: الرئيسية (زي مول الخدمات)، وعربية المستخدم تتحفظ على الجهاز.
async function done(fb, uid, path = '/') {
  try { setMyCar((await service.readProfile(fb, uid))?.cars?.[0]); } catch (error) { console.error(error); }
  go(path);
}

function askTerms(t, fb, user) {
  const dialog = el('dialog', { className: 'authcard', oncancel: (e) => e.preventDefault() }, el('h2', { textContent: t('auth.termsTitle') }),
    el('p', {}, el('a', { href: '#/terms', target: '_blank', textContent: t('auth.termsLink') }), ' · ', el('a', { href: '#/privacy', target: '_blank', textContent: t('auth.privacyLink') })),
    el('button', { type: 'button', className: 'btn', textContent: t('auth.accept'), onclick: async () => {
      try { await service.saveProfile(fb, user.uid, { terms: true }); } catch (error) { console.error(error); }
      dialog.close(); dialog.remove(); await done(fb, user.uid);
    } }),
    el('button', { type: 'button', textContent: t('auth.logout'), onclick: async () => { await service.signOut(fb); dialog.close(); dialog.remove(); } }));
  document.body.append(dialog); dialog.showModal();
}

function google(t, fb) {
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'button', className: 'google', onclick: async () => {
    button.disabled = true; note.textContent = '';
    try {
      const result = await service.signInGoogle(fb);
      if (result) await (result.needsTerms ? askTerms(t, fb, result.user) : done(fb, result.user.uid));
    } catch (error) { console.error(error); note.textContent = t(error.code === 'auth/unauthorized-domain' ? 'auth.errDomain' : error.code === 'auth/operation-not-allowed' ? 'auth.errProvider' : 'auth.errUnknown'); }
    button.disabled = false;
  } }, el('b', { textContent: 'G' }), t('auth.google'));
  return el('div', {}, button, note, el('div', { className: 'or', textContent: t('auth.or') }));
}

export const login = needsFirebase(({ t }, fb) => {
  const email = input(t, 'email', 'email', { autocomplete: 'email' });
  const [pass, passBox] = password(t);
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn wide', textContent: t('auth.login') });
  const node = el('form', {}, email, passBox, el('p', { className: 'end' }, link(t, '/reset', 'reset')), button, note);
  submitting(t, node, button, note, async () => {
    const { user } = await service.signIn(fb, { email: email.value, password: pass.value });
    await done(fb, user.uid);
  });
  return shell(t, 'login', google(t, fb), node, el('p', {}, t('auth.noAccount'), ' ', link(t, '/register', 'register')));
});

export const register = needsFirebase(({ t }, fb) => {
  const name = input(t, 'name', 'text', { autocomplete: 'name', maxLength: 60 });
  const email = input(t, 'email', 'email', { autocomplete: 'email' });
  const phone = input(t, 'phone', 'tel', { autocomplete: 'tel', required: false });
  const [pass, passBox] = password(t, true);
  const roles = ['buyer', 'seller'].map((v, i) => [v, el('input', { type: 'radio', name: 'role', value: v, checked: i === 0 })]);
  const terms = el('input', { type: 'checkbox', required: true });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn wide', textContent: t('auth.register') });
  const node = el('form', {}, name, email, phone, el('small', { textContent: t('auth.phoneHint') }), passBox,
    el('div', { className: 'roles' }, ...roles.map(([v, radio]) => el('label', {}, radio, el('span', { textContent: t(`auth.${v}`) })))),
    el('label', { className: 'terms' }, terms, el('span', {}, t('auth.agree'), ' ', el('a', { href: '#/terms', target: '_blank', textContent: t('auth.termsLink') }), ' ', t('auth.and'), ' ', el('a', { href: '#/privacy', target: '_blank', textContent: t('auth.privacyLink') }))),
    button, note);
  submitting(t, node, button, note, async () => {
    const seller = roles[1][1].checked;
    const data = { name: name.value, email: email.value, phone: phone.value.trim(), password: pass.value };
    // التليفون إجباري للبائع بس.
    const problem = checkSignup({ ...data, phone: data.phone || (seller ? '' : '00000000') });
    if (problem) return t(`auth.${problem}`);
    await service.signUp(fb, data);
    // أي حساب جديد مشتري. اللي اختار «بائع» يتفتحله التحقق، والإدارة توافق.
    go(seller ? '/sell' : '/');
  });
  return shell(t, 'register', google(t, fb), node, el('p', {}, t('auth.haveAccount'), ' ', link(t, '/login', 'login')));
});

export const reset = needsFirebase(({ t }, fb) => {
  const email = input(t, 'email', 'email');
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn wide', textContent: t('auth.send') });
  const node = el('form', {}, email, button, note);
  submitting(t, node, button, note, async () => { await service.resetPassword(fb, email.value); return t('auth.sent'); });
  return shell(t, 'reset', node, el('p', {}, link(t, '/login', 'login')));
});

export const account = needsFirebase(accountPage);
