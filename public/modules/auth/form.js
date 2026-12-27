// نموذج: يمنع الضغط المكرر ويعرض الخطأ جوه النموذج نفسه.
import { el } from '../../core/dom.js';
import { errorKey } from './logic.js';

export function form(t, fields, label, submit) {
  const note = el('p', { className: 'note', role: 'status' });
  const button = el('button', { type: 'submit', className: 'btn', textContent: t(label) });
  const inputs = fields.map(([name, type, value = '']) => el('input', { name, type, value, required: true }));
  const node = el('form', { className: 'card stack' },
    ...fields.map(([name], i) => el('label', {}, t(`auth.${name}`), inputs[i])), button, note);
  node.addEventListener('submit', async (event) => {
    event.preventDefault();
    button.disabled = true;
    note.textContent = '';
    try {
      const data = Object.fromEntries(inputs.map((i) => [i.name, i.value]));
      note.textContent = (await submit(data)) ?? '';
    } catch (error) {
      console.error(error);
      note.textContent = t(`auth.${errorKey(error)}`);
    } finally {
      button.disabled = false;
    }
  });
  return node;
}
