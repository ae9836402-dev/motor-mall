// فورمات المتجر: كل فورم بيحفظ حقوله بس (merge).
import { el, field } from '../../core/dom.js';
import { touch } from '../../core/catalog.js';
import { governorates, governoratesEn } from '../../core/places.js';
import { uploadImage } from './image.js';
import * as data from './data.js';

export const THEMES = ['showroom', 'garage', 'racing', 'blueprint', 'road', 'steel', 'desert', 'night', 'forest', 'ocean', 'carbon', 'sunset'];
const input = (value, props = {}) => el('input', { ...props, value: value ?? '' });
const area = (value, maxLength) => el('textarea', { maxLength, rows: 3, value: value ?? '' });
const choose = (values, label, current) => { const s = el('select', {}, ...values.map((v) => el('option', { value: v, textContent: label(v) }))); s.value = current || values[0]; return s; };

function form(t, fields, button, save) {
  const note = el('p', { role: 'status' });
  const node = el('form', { className: 'card stack' }, ...fields.map(([key, control]) => field(t(`stores.${key}`), control)), el('button', { type: 'submit', className: 'btn', textContent: t(button) }), note);
  node.onsubmit = async (e) => {
    e.preventDefault();
    try { await save(); note.textContent = t('stores.saved'); }
    catch (error) { console.error(error); note.textContent = t('stores.denied'); }
  };
  return node;
}

export function createForm(t, fb, id, ownerId) {
  const name = input('', { required: true, maxLength: 60 }), about = area('', 500), policy = area('', 1000);
  policy.required = true;
  return form(t, [['name', name], ['about', about], ['policy', policy]], 'stores.create', async () => {
    await data.save(fb, id, { ownerId, name: name.value.trim(), about: about.value.trim(), policy: policy.value.trim(), logo: '', cover: '', theme: 'showroom' });
    location.hash = `#/merchant?store=${id}&tab=stores.settings`;
  });
}

export function settingsForm({ t, lang }, fb, store, categories) {
  const name = input(store.name, { required: true, maxLength: 60 }), tagline = input(store.tagline, { maxLength: 80 });
  const about = area(store.about, 500), policy = area(store.policy, 1000), returnPolicy = area(store.returnPolicy, 1000);
  const governorate = choose(['', ...governorates], (g) => (lang === 'en' ? governoratesEn[governorates.indexOf(g)] : g) || '—', store.governorate);
  const city = input(store.city, { maxLength: 60 });
  const picked = categories.map((c) => [c, el('input', { type: 'checkbox', checked: (store.categories ?? []).includes(c.id) })]);
  const boxes = el('div', { className: 'checks' }, ...picked.map(([c, box]) => el('label', {}, box, ` ${lang === 'en' ? c.en : c.ar}`)));
  const paused = el('input', { type: 'checkbox', checked: !!store.paused });
  return form(t, [['name', name], ['tagline', tagline], ['about', about], ['governorate', governorate], ['city', city], ['categories', boxes], ['policy', policy], ['returnPolicy', returnPolicy], ['paused', paused]], 'stores.save', async () => {
    const chosen = picked.filter(([, box]) => box.checked).map(([c]) => c.id);
    if (categories.length && (chosen.length < 1 || chosen.length > 3)) throw new Error('categories');
    await data.save(fb, store.id, { ownerId: store.ownerId, name: name.value.trim(), tagline: tagline.value.trim(), about: about.value.trim(), policy: policy.value.trim(), returnPolicy: returnPolicy.value.trim(), governorate: governorate.value, city: city.value.trim(), categories: chosen, paused: paused.checked });
    if (paused.checked !== !!store.paused) await touch(fb, { store: store.id });
    store.paused = paused.checked;
  });
}

export function designForm({ t }, fb, store) {
  const file = () => el('input', { type: 'file', accept: 'image/jpeg,image/png' });
  const logo = file(), cover = file();
  const theme = choose(THEMES, (v) => t(`stores.${v}`), store.theme);
  const sort = choose(['newest', 'cheap', 'expensive', 'name'], (v) => t(`stores.sort_${v}`), store.sort);
  const layout = choose(['three', 'four', 'list'], (v) => t(`stores.layout_${v}`), store.layout);
  const banner = input(store.banner, { maxLength: 120 });
  return form(t, [['logo', logo], ['cover', cover], ['theme', theme], ['sort', sort], ['layout', layout], ['banner', banner]], 'stores.save', async () => {
    const pick = async (i, old) => (i.files[0] ? uploadImage(fb, i.files[0]) : old ?? '');
    const images = { logo: await pick(logo, store.logo), cover: await pick(cover, store.cover) };
    await data.save(fb, store.id, { ownerId: store.ownerId, ...images, theme: theme.value, sort: sort.value, layout: layout.value, banner: banner.value.trim() });
    Object.assign(store, images);
  });
}
