// الدخول وإنشاء الحساب
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { currentUser, signIn, signUp, signOut } from './auth.data.js';

const fields = [
  { name: 'email', label: 'البريد الإلكتروني', type: 'email' },
  { name: 'password', label: 'كلمة المرور (6 حروف على الأقل)', type: 'password' },
];

export async function loginPage() {
  const user = await currentUser();
  if (user) {
    return el('div', { className: 'block' },
      el('p', { textContent: `داخل بحساب ${user.email}` }),
      el('button', { textContent: 'خروج', onclick: async () => { await signOut(); location.hash = '#/'; } }));
  }
  const enter = (action) => async ({ email, password }) => { await action(email, password); location.hash = '#/'; };
  return el('div', {},
    el('h1', { className: 'block', textContent: 'دخول' }), buildForm(fields, {}, 'ادخل', enter(signIn)),
    el('h2', { className: 'block', textContent: 'حساب جديد' }), buildForm(fields, {}, 'اعمل حساب', enter(signUp)));
}
