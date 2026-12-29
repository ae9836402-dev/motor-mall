import { touch } from '../../core/catalog.js';
import { subName } from '../../core/subs.js';
// إدارة قطع التاجر: إضافة وتعديل وإيقاف وحذف.
import { el, field } from '../../core/dom.js';
import { hasContact } from '../../core/contact.js';
import * as data from './data.js';
import { condSelect } from '../../core/cars.js';
import { fitsEditor } from './fits.js';
import { checkPart } from './logic.js';

// بحث في قطعك، وإظهار أو إخفاء أي قطعة من غير ما تمسحها.
function searchable(node, t) {
  const search = el('input', { type: 'search', placeholder: t('parts.search'), 'aria-label': t('parts.search') });
  search.oninput = () => { for (const row of node.querySelectorAll('[data-part]')) row.hidden = !row.textContent.toLowerCase().includes(search.value.trim().toLowerCase()); };
  node.prepend(search);
  return node;
}

export async function manage(ctx, fb, uid, stores) {
  const { t, lang } = ctx;
  const source = ctx.slot('categories:source')[0];
  const categories = source ? await source.load() : [];
  const cars = (await ctx.slot('cars:source')[0]?.load()) ?? [];
  const own = ctx.storeId ? stores.filter((s) => s.id === ctx.storeId) : stores;
  const options = (items) => items.map(([value, textContent]) => el('option', { value, textContent }));
  const editor = (part) => {
    const store = el('select', {}, ...options(own.map((s) => [s.id, s.name])));
    const category = el('select', { required: true }, ...options(categories.map((c) => [c.id, c[lang]])));
    const sub = el('select', {});
    const fill = () => sub.replaceChildren(...options((categories.find((c) => c.id === category.value)?.subs ?? []).map((s) => [s, subName(s, lang)])));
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
    const condition = condSelect(lang, part?.condition ?? '');
    condition.required = true;
    const fits = fitsEditor(cars, lang, t, part?.fits);
    const shippingFee = el('input', { type: 'number', min: '0', step: 'any', required: true, value: part?.shippingFee ?? '' });
    const returnDays = el('input', { type: 'number', min: '0', max: '365', step: '1', required: true, value: part?.returnDays ?? 14 });
    const pick = (values, current) => { const s = el('select', {}, ...['', ...values].map((v) => el('option', { value: v, textContent: t(`parts.${v || 'na'}`) }))); s.value = current ?? ''; return s; };
    const side = pick(['right', 'left', 'both'], part?.side);
    const axle = pick(['front', 'rear'], part?.axle);
    const note = el('p', { role: 'status' });
    const button = el('button', { type: 'submit', className: 'btn', textContent: t('parts.save') });
    const form = el('form', { className: 'card stack' },
      ...[['inStore', store], ['category', category], ['sub', sub], ['name', title], ['condition', condition], ['price', price], ['stock', stock], ['delivery', delivery], ['shippingFee', shippingFee], ['returnDays', returnDays], ['side', side], ['axle', axle], ['description', description], ['images', files], ['active', active]]
        .map(([key, input]) => field(t(`parts.${key}`), input)), fits.node, button, note);
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const value = { title: title.value.trim(), price: Number(price.value), stock: Number(stock.value) };
      const problem = checkPart(value) ?? (fits.valid() ? null : 'errCar') ?? (Number.isInteger(Number(returnDays.value)) && returnDays.value !== '' && Number(returnDays.value) >= 0 && Number(returnDays.value) <= 365 ? null : 'errReturn') ?? (hasContact(`${value.title} ${description.value}`) ? 'errContact' : null) ?? (files.files.length > 4 ? 'errImages' : null);
      if (problem) return void (note.textContent = t(`parts.${problem}`));
      button.disabled = true;
      try {
        const images = files.files.length ? await Promise.all([...files.files].map((f) => data.uploadImage(fb, f))) : part?.images ?? [];
        await data.save(fb, part?.id, { ...value, deliveryDays: Number(delivery.value), shippingFee: Number(shippingFee.value), returnDays: Math.trunc(Number(returnDays.value)), side: side.value, axle: axle.value, ownerId: uid, storeId: store.value, category: category.value, sub: sub.value, condition: condition.value, fits: fits.value(), description: description.value.trim(), images, active: active.checked });
        note.textContent = t('parts.saved');
        if (!part) form.reset();
      } catch (error) { console.error(error); note.textContent = t('failed'); }
      button.disabled = false;
    });
    return form;
  };
  const rows = (await data.owned(fb, uid)).filter((p) => !ctx.storeId || p.storeId === ctx.storeId).map((part) => {
    const summary = () => `${part.title} · ${part.price} · ${t('parts.stock')}: ${part.stock}${part.active ? '' : ` · ${t('parts.off')}`}`;
    const row = el('details', { 'data-part': '' }, el('summary', { textContent: summary() }), editor(part));
    // القطعة المخفية من الإدارة التاجر ما يقدرش يظهرها.
    if (!part.hidden) row.append(el('button', { type: 'button', textContent: t(part.active ? 'parts.hide' : 'parts.showPart'), onclick: async (event) => {
      try {
        await fb.store.updateDoc(fb.store.doc(fb.db, 'parts', part.id), { active: !part.active });
        part.active = !part.active; row.firstChild.textContent = summary(); event.target.textContent = t(part.active ? 'parts.hide' : 'parts.showPart');
        await touch(fb, { id: part.id });
      } catch (error) { console.error(error); event.target.textContent = t('parts.editFirst'); }
    } }));
    row.append(el('button', { type: 'button', textContent: t('parts.remove'), onclick: async (event) => {
      // ضغطتين للتأكيد
      if (!event.target.dataset.sure) { event.target.dataset.sure = '1'; return void (event.target.textContent = t('parts.sure')); }
      try { await data.remove(fb, part.id); row.remove(); } catch (error) { console.error(error); }
    } }));
    return row;
  });
  return searchable(el('section', {}, el('details', {}, el('summary', { textContent: t('parts.add') }), editor()), ...rows), t);
}
