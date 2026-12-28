// محرر العربيات اللي القطعة بتنفع لها (لحد 10).
import { el } from '../../core/dom.js';
import { carPicker, years, labels } from '../../core/cars.js';

export function fitsEditor(cars, lang, t, saved = []) {
  const l = labels(lang);
  const rows = [], list = el('div', {});
  const all = el('input', { type: 'checkbox', checked: saved.some((f) => f.make === '*') });
  const add = (value = {}) => {
    if (rows.length >= 10) return;
    const { make, model } = carPicker(cars, lang, value);
    const row = { make, model, from: years(l.from, value.from), to: years(l.to, value.to) };
    const node = el('div', { className: 'filters' }, make, model, row.from, row.to, el('button', { type: 'button', textContent: '×', 'aria-label': t('parts.remove'), onclick: () => { rows.splice(rows.indexOf(row), 1); node.remove(); } }));
    rows.push(row); list.append(node);
  };
  saved.filter((f) => f.make !== '*').forEach(add);
  if (!saved.length) add();
  const node = el('fieldset', {}, el('legend', { textContent: t('parts.fits') }), el('label', {}, t('parts.allCars'), all), list, el('button', { type: 'button', textContent: t('parts.addCar'), onclick: () => add() }));
  const value = () => (all.checked ? [{ make: '*' }] : rows.filter((r) => r.make.value).map((r) => ({ make: r.make.value, model: r.model.value, from: Number(r.from.value) || 0, to: Number(r.to.value) || 0 })));
  const valid = () => all.checked || (rows.length > 0 && rows.every((r) => r.make.value && r.model.value && r.from.value));
  return { node, value, valid };
}
