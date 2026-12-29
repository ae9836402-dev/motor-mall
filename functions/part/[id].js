import { find, validId, respond, heading, link, list, crumbs, categories } from '../_shared/seo.js';

const CONDITION = { new: 'NewCondition', aftermarket: 'NewCondition', used: 'UsedCondition', refurbished: 'RefurbishedCondition' };

export async function onRequestGet(context) {
  const { id } = context.params;
  if (!validId(id)) return respond(context, null, 404);
  const { data: part, status } = await find(context.env, 'parts', id);
  if (!part || part.hidden || part.active === false) return respond(context, null, part ? 404 : status);
  const { origin } = new URL(context.request.url);
  const cars = (part.fits ?? []).filter((f) => f.make && f.make !== '*').map((f) => `${f.make} ${f.model ?? ''}`.trim());
  const title = [part.title, cars[0], 'بسعر ' + part.price + ' ج.م'].filter(Boolean).join(' - ');
  const description = `${part.title}${cars.length ? ` لـ ${cars.join('، ')}` : ''} بسعر ${part.price} جنيه. ${part.description ?? ''}`.slice(0, 160);
  const image = part.images?.[0] && `${origin}/api/image?key=${part.images[0]}`;
  const category = categories.find((c) => c.id === part.category);
  const trail = [...(category ? [[category.ar, `/c/${category.id}`]] : []), [part.title, `/part/${id}`]];
  return respond(context, {
    title, description, image,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'Product', name: part.title, description, ...(image && { image }), ...(category && { category: category.ar }),
      offers: { '@type': 'Offer', price: part.price, priceCurrency: 'EGP', url: `${origin}/part/${id}`, availability: `https://schema.org/${part.stock > 0 ? 'InStock' : 'OutOfStock'}`, ...(CONDITION[part.condition] && { itemCondition: `https://schema.org/${CONDITION[part.condition]}` }) } }, crumbs(origin, trail)] },
    content: heading(part.title, description) + (cars.length ? list(cars.map((c) => c.replace(/[<>&]/g, ''))) : '') + list([...(category ? [link(`/c/${category.id}`, category.ar)] : []), ...(part.storeId ? [link(`/store/${part.storeId}`, 'المتجر')] : [])]),
  });
}
