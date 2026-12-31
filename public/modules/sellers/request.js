// صفحة «بيع معنا»: طلب توثيق التاجر.
import { el, page } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { currentUser } from '../../core/session.js';
import { upload, nationalId } from './api.js';

export async function request({ t }) {
  const screen = (...content) => page(t('sellers.title'), t('sellers.intro'), ...content);
  const text = (key) => el('p', { className: 'card', textContent: t(key) });
  const fb = await getFirebase();
  if (!fb) return screen(text('sellers.off'));
  const user = await currentUser(fb);
  if (!user) return screen(el('a', { href: '#/login', className: 'btn', textContent: t('sellers.login') }));
  const ref = fb.store.doc(fb.db, 'kyc', user.uid);
  const saved = (await fb.store.getDoc(ref)).data();
  if (saved && saved.status !== 'rejected') {
    const open = saved.status !== 'resubmitted';
    return screen(text(`sellers.${saved.status}`), open ? el('a', { className: 'btn', href: '#/merchant', textContent: t('sellers.openStore') }) : null);
  }

  const name = el('input', { required: true, maxLength: 80 });
  const number = el('input', { required: true, inputMode: 'numeric', pattern: '[0-9]{14}', maxLength: 14, autocomplete: 'off' });
  const front = el('input', { type: 'file', accept: 'image/jpeg,image/png', required: true });
  const back = el('input', { type: 'file', accept: 'image/jpeg,image/png', required: true });
  const button = el('button', { type: 'submit', className: 'btn', textContent: t('sellers.send') });
  const note = el('p', { role: 'status' });
  const form = el('form', { className: 'card stack' },
    el('label', {}, t('sellers.name'), name), el('label', {}, t('sellers.nid'), number), el('label', {}, t('sellers.front'), front), el('label', {}, t('sellers.back'), back),
    el('p', { textContent: t('sellers.privacy') }), button, note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    try {
      const { cipher } = await nationalId(fb, { number: number.value });
      await upload(fb, 'front', front.files[0]);
      await upload(fb, 'back', back.files[0]);
      await fb.store.setDoc(ref, { fullName: name.value.trim(), status: saved ? 'resubmitted' : 'pending', reason: '', nid: cipher });
      if (saved) return void form.replaceWith(text('sellers.resubmitted'));
      // المتجر اتفتح: تحديث الصفحة علشان القوائم تعرف إنك بقيت بائع.
      location.hash = '#/merchant';
      location.reload();
    } catch (error) {
      console.error(error);
      note.textContent = t(String(error.message).endsWith('409') ? 'sellers.duplicate' : 'sellers.error');
      button.disabled = false;
    }
  });
  return screen(saved?.status === 'rejected' && el('p', { className: 'card', textContent: `${t('sellers.rejected')} ${saved.reason}` }), form);
}
