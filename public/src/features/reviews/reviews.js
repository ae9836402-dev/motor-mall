// التقييمات: كتابة وعرض
import { el } from '../../shared/dom.js';
import { buildForm } from '../../shared/form.js';
import { list, save } from '../../shared/db.js';

const stars = [5, 4, 3, 2, 1].map((n) => ({ id: String(n), name: `${n} من 5` }));

export const reviewForm = (order) => buildForm(
  [{ name: 'rating', label: 'التقييم', options: stars }, { name: 'text', label: 'رأيك', optional: true }],
  {}, 'ابعت التقييم', async ({ rating, text }) => {
    await save('reviews', { partId: order.partId, customerId: order.customerId, rating: Number(rating), text }, order.id);
    alert('اتسجل تقييمك.');
  });

export async function reviewsList(partId) {
  const reviews = await list('reviews', 'partId', partId);
  return el('section', {}, el('h2', { textContent: 'التقييمات' }),
    ...(reviews.length ? reviews.map((r) => el('p', { textContent: `${r.rating} من 5. ${r.text}` }))
      : [el('p', { textContent: 'لسه مفيش تقييمات.' })]));
}
