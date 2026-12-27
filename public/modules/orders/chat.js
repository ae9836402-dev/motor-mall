import { el } from '../../core/dom.js';
import { hasContact } from '../../core/contact.js';

export function chat(t, fb, orderId, uid, sent) {
  const col = fb.store.collection(fb.db, 'orders', orderId, 'messages');
  const log = el('div', { 'aria-live': 'polite' });
  const input = el('input', { maxLength: 500, required: true, placeholder: t('orders.message') });
  const form = el('form', { className: 'filters' }, input, el('button', { type: 'submit', textContent: t('orders.send') }));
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
    (snap) => log.replaceChildren(...snap.docs.map((d) => el('p', { textContent: `${d.data().from === uid ? t('orders.me') : t('orders.other')}: ${d.data().text}` }))),
    (error) => { console.error(error); log.textContent = t('failed'); });
  addEventListener('hashchange', stop, { once: true });
  return el('section', { className: 'card' }, el('h2', { textContent: t('orders.chat') }), log, form);
}
