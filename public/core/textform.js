// نموذج نص واحد بزر، يعرض الخطأ مكانه.
import { el } from './dom.js';
export function textForm(t, label, action, submit) {
  const area = el('textarea', { required: true, maxLength: 1000, rows: 3, placeholder: label, 'aria-label': label });
  const note = el('p', { role: 'status' });
  const button = el('button', { type: 'submit', textContent: action });
  const form = el('form', { className: 'card stack' }, area, button, note);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!area.value.trim()) return;
    button.disabled = true;
    try { await submit(area.value.trim()); dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (error) { console.error(error); note.textContent = t('failed'); button.disabled = false; }
  });
  return form;
}
export function choice(t, label, run) {
  const button = el('button', { type: 'button', textContent: label, onclick: async () => {
    button.disabled = true;
    try { await run(); dispatchEvent(new HashChangeEvent('hashchange')); }
    catch (error) { console.error(error); button.textContent = t('failed'); }
  } });
  return button;
}
