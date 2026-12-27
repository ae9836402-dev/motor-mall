import { el, page, card } from '../../core/dom.js';
import { words } from '../../core/i18n.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { textForm } from '../../core/textform.js';

const ticket = (t, d, extra) => el('div', { className: 'card' }, el('p', { textContent: d.data().text }),
  el('p', { textContent: d.data().reply ? `${t('support.answer')} ${d.data().reply}` : t('support.waiting') }), extra);

async function view({ t }) {
  const screen = (...c) => page(t('support.title'), t('support.intro'), ...c);
  const fb = await getFirebase();
  const user = fb && await currentUser(fb);
  if (!user) return screen(el('a', { className: 'btn', href: '#/login', textContent: t('support.login') }));
  const col = fb.store.collection(fb.db, 'tickets');
  const mine = (await fb.store.getDocs(fb.store.query(col, fb.store.where('uid', '==', user.uid)))).docs;
  return screen(textForm(t, t('support.text'), t('support.send'), (text) => fb.store.addDoc(col, { uid: user.uid, text, reply: '' })),
    ...mine.map((d) => ticket(t, d)));
}

async function adminTab({ t }, fb) {
  const { query, collection, where, getDocs, updateDoc } = fb.store;
  const found = (await getDocs(query(collection(fb.db, 'tickets'), where('reply', '==', '')))).docs;
  return found.length ? el('div', {}, ...found.map((d) => ticket(t, d, textForm(t, t('support.reply'), t('support.send'), (reply) => updateDoc(d.ref, { reply }))))) : card(t('support.none'));
}

export default {
  id: 'support',
  requires: ['auth'],
  routes: { '/support': view },
  slots: { footer: [{ order: 10, path: '/support', label: 'support.title' }], 'admin:tabs': [{ order: 25, label: 'support.title', render: adminTab }] },
  strings: words({ title: ['الدعم', 'Support'], intro: ['اكتب مشكلتك وهنرد عليك هنا.', 'Tell us the problem.'], login: ['ادخل عشان تبعت', 'Log in to send'], text: ['رسالتك', 'Your message'], send: ['ابعت', 'Send'], answer: ['الرد:', 'Reply:'], waiting: ['في انتظار الرد', 'Waiting'], reply: ['رد الإدارة', 'Admin reply'], none: ['مفيش رسائل جديدة.', 'No new messages.'] }),
};
