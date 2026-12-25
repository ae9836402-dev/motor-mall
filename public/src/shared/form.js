// نموذج يتبني من قائمة حقول: لإضافة حقل، سطر واحد في القائمة
import { el } from './dom.js';
import { uploadImage } from './upload.js';

export function buildForm(fields, values, submitText, onSubmit) {
  const inputs = fields.map((f) => {
    let input;
    if (f.options) {
      input = el('select', { multiple: f.type === 'multi', required: true },
        ...f.options.map((o) => el('option', { value: o.id, textContent: o.name })));
      const current = [values[f.name] ?? []].flat();
      if (current.length) for (const o of input.options) o.selected = current.includes(o.value);
    } else if (f.type === 'textarea') {
      input = el('textarea', { rows: 8, value: values[f.name] ?? '', required: true });
    } else if (f.type === 'image') {
      input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp' });
    } else if (f.type === 'checkbox') {
      input = el('input', { type: 'checkbox', checked: Boolean(values[f.name]) });
    } else {
      input = el('input', { type: f.type ?? 'text', value: values[f.name] ?? '', required: !f.optional });
      if (f.type === 'number') input.min = '0';
    }
    return { f, input };
  });
  const message = el('p', { role: 'status' });
  const button = el('button', { textContent: submitText });
  const form = el('form', { className: 'form' },
    ...inputs.map(({ f, input }) => el('label', {}, f.label, input)), button, message);
  form.onsubmit = async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(inputs.map(({ f, input }) => [f.name,
      f.type === 'checkbox' ? input.checked
      : f.type === 'multi' ? [...input.selectedOptions].map((o) => o.value)
      : f.type === 'number' ? Number(input.value) : input.value.trim()]));
    button.disabled = true;
    try {
      for (const { f, input } of inputs) {
        if (f.type !== 'image') continue;
        data[f.name] = input.files[0] ? await uploadImage(input.files[0], f.secret) : values[f.name] ?? '';
      }
      await onSubmit(data);
    }
    catch (error) { message.textContent = 'ماتحفظش. راجع البيانات والصلاحيات والاتصال.'; console.error(error); }
    button.disabled = false;
  };
  return form;
}
