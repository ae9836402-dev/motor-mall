import { el } from '../../core/dom.js';
import { getFirebase } from '../../core/firebase.js';
import { safely } from '../../core/safe.js';

export const PLACES = ['home', 'parts', 'part'];
// سطر لكل باقة: الاسم|الأيام|السعر|المكان (home أو parts أو part)
export const parsePackages = (text) => String(text ?? '').split('\n').map((line) => { const [name, days, price, place] = line.split('|').map((x) => x?.trim()); return { name, days: Number(days), price: Number(price), place }; }).filter((p) => p.name && p.days > 0 && p.price >= 0 && PLACES.includes(p.place));

// الإعلانات السارية بقراءة واحدة كل 5 دقايق.
let memo, at = 0;
export function running(fb) {
  if (!memo || Date.now() - at > 300000) {
    at = Date.now();
    memo = fb.store.getDocs(fb.store.query(fb.store.collection(fb.db, 'ads'), fb.store.where('until', '>', Date.now()))).then((s) => s.docs.map((d) => ({ id: d.id, ...d.data() }))).catch(() => { memo = null; return []; });
  }
  return memo;
}
export const show = (place) => async ({ t }, currentId) => {
  const fb = await getFirebase();
  if (!fb) return null;
  const found = ((await safely(() => running(fb), [])) ?? []).filter((a) => a.place === place && a.partId !== currentId).sort(() => Math.random() - 0.5).slice(0, 4);
  return found.length ? el('section', { className: 'ads' }, el('small', { textContent: t('ads.label') }), el('div', { className: 'grid' }, ...found.map((a) => el('a', { className: 'card', href: `#/part?id=${a.partId}` },
    a.image ? el('img', { className: 'proof', alt: a.title, loading: 'lazy', src: `/api/image?key=${a.image}` }) : null, el('strong', { textContent: a.title }), el('p', { textContent: `${a.price} ${t('ads.egp')}` }))))) : null;
};
