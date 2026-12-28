import { el } from '../../core/dom.js';
import { hasContact } from '../../core/contact.js';

export function chat(t, fb, orderId, uid, sent) {
  const col = fb.store.collection(fb.db, 'orders', orderId, 'messages');
  const log = el('div', { 'aria-live': 'polite' });
  const input = el('input', { maxLength: 500, required: true, placeholder: t('orders.message') });
  const auth = async () => ({ Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` });
  const file = el('input', { type: 'file', accept: 'image/jpeg,image/png', 'aria-label': t('orders.photo') });
  file.onchange = async () => {
    try {
      const res = await fetch(`/api/proof?chat=${orderId}`, { method: 'POST', headers: await auth(), body: file.files[0] });
      if (!res.ok) throw new Error('upload');
      await fb.store.addDoc(col, { from: uid, text: (await res.json()).key, at: fb.store.serverTimestamp() }); file.value = ''; sent?.();
    } catch (error) { console.error(error); log.append(el('p', { textContent: t('failed') })); }
  };
  const line = (m) => {
    const who = `${m.from === uid ? t('orders.me') : t('orders.other')}: `;
    if (!m.text.startsWith(`chat/${orderId}/`)) return el('p', { textContent: who + m.text });
    return el('p', {}, who, el('button', { type: 'button', textContent: t('orders.photo'), onclick: async (e) => {
      const res = await fetch(`/api/proof?key=${m.text}`, { headers: await auth() });
      if (res.ok) e.target.replaceWith(el('img', { className: 'proof', alt: t('orders.photo'), src: URL.createObjectURL(await res.blob()) }));
    } }));
  };
  const form = el('form', { className: 'filters' }, input, file, el('button', { type: 'submit', textContent: t('orders.send') }));
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const text = input.value.trim();
    if (!text) return;
    if (hasContact(text)) return void (input.setCustomValidity(t('orders.noContact')), input.reportValidity());
    input.value = '';
    try { await fb.store.addDoc(col, { from: uid, text, at: fb.store.serverTimestamp() }); sent?.(); }
    catch (error) { console.error(error); input.value = text; }
  });
  input.oninput = () => input.setCustomValidity('');
  const stop = fb.store.onSnapshot(fb.store.query(col, fb.store.orderBy('at'), fb.store.limit(200)),
    (snap) => log.replaceChildren(...snap.docs.map((d) => line(d.data()))),
    (error) => { console.error(error); log.textContent = t('failed'); });
  addEventListener('hashchange', stop, { once: true });
  return el('section', { className: 'card' }, el('h2', { textContent: t('orders.chat') }), log, form);
}
