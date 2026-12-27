// إدارة قطع التاجر: إضافة وتعديل وإيقاف وحذف.
import { el, field } from '../../core/dom.js';
import { hasContact } from '../../core/contact.js';
import * as data from './data.js';
import { checkPart } from './logic.js';

export async function manage(ctx, fb, uid, stores) {
  const { t, lang } = ctx;
  const source = ctx.slot('categories:source')[0];
  const categories = source ? await source.load() : [];
  const options = (items) => items.map(([value, textContent]) => el('option', { value, textContent }));
  const editor = (part) => {
    const store = el('select', {}, ...options(stores.map((s) => [s.id, s.name])));
    const category = el('select', { required: true }, ...options(categories.map((c) => [c.id, c[lang]])));
    const sub = el('select', {});
    const fill = () => sub.replaceChildren(...options((categories.find((c) => c.id === category.value)?.subs ?? []).map((s) => [s, s])));
    const title = el('input', { required: true, maxLength: 100, value: part?.title ?? '' });
    const price = el('input', { type: 'number', min: '1', step: 'any', required: true, value: part?.price ?? '' });
    const stock = el('input', { type: 'number', min: '0', step: '1', required: true, value: part?.stock ?? 1 });
    const delivery = el('input', { type: 'number', min: '1', max: '60', value: part?.deliveryDays ?? 3 });
    const description = el('textarea', { maxLength: 2000, value: part?.description ?? '' });
    const files = el('input', { type: 'file', accept: 'image/jpeg,image/png', multiple: true });
    const active = el('input', { type: 'checkbox', checked: part?.active ?? true });
    if (part) { store.value = part.storeId; category.value = part.category; }
    fill(); category.onchange = fill;
    if (part) sub.value = part.sub;
    const note = el('p', { role: 'status' });
    const button = el('button', { type: 'submit', className: 'btn', textContent: t('parts.save') });
    const form = el('form', { className: 'card stack' },
      ...[['inStore', store], ['category', category], ['sub', sub], ['name', title], ['price', price], ['stock', stock], ['delivery', delivery], ['description', description], ['images', files], ['active', active]]
        .map(([key, input]) => field(t(`parts.${key}`), input)), button, note);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = { title: title.value.trim(), price: Number(price.value), stock: Number(stock.value) };
      const problem = checkPart(value) ?? (hasContact(`${value.title} ${description.value}`) ? 'errContact' : null) ?? (files.files.length > 4 ? 'errImages' : null);
      if (problem) return void (note.textContent = t(`parts.${problem}`));
      button.disabled = true;
      try {
        const images = files.files.length ? await Promise.all([...files.files].map((f) => data.uploadImage(fb, f))) : part?.images ?? [];
        await data.save(fb, part?.id, { ...value, deliveryDays: Number(delivery.value), ownerId: uid, storeId: store.value, category: category.value, sub: sub.value, description: description.value.trim(), images, active: active.checked });
        note.textContent = t('parts.saved');
        if (!part) form.reset();
      } catch (error) { console.error(error); note.textContent = t('failed'); }
      button.disabled = false;
    });
    return form;
  };
  const rows = (await data.owned(fb, uid)).map((part) => {
    const row = el('details', {}, el('summary', { textContent: part.title }), editor(part));
    row.append(el('button', { type: 'button', textContent: t('parts.remove'), onclick: async (event) => {
      // ضغطتين للتأكيد
      if (!event.target.dataset.sure) { event.target.dataset.sure = '1'; return void (event.target.textContent = t('parts.sure')); }
      try { await data.remove(fb, part.id); row.remove(); } catch (error) { console.error(error); }
    } }));
    return row;
  });
  return el('section', {}, el('details', {}, el('summary', { textContent: t('parts.add') }), editor()), ...rows);
}
