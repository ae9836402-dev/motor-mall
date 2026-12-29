import { find, validId, respond, heading, link, list, crumbs } from '../_shared/seo.js';
import { read } from '../_shared/catalog.js';

export async function onRequestGet(context) {
  const { id } = context.params;
  if (!validId(id)) return respond(context, null, 404);
  const { data: store, status } = await find(context.env, 'stores', id);
  if (!store || store.paused) return respond(context, null, store ? 404 : status);
  const { origin } = new URL(context.request.url);
  const description = String(store.tagline || store.about || store.name).slice(0, 160);
  const image = store.logo && `${origin}/api/image?key=${store.logo}`;
  const parts = context.env.KYC ? ((await read(context.env).catch(() => null))?.parts.filter((p) => p.storeId === id).slice(0, 100) ?? []) : [];
  return respond(context, {
    title: `${store.name} - قطع غيار سيارات`, description, image,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'AutoPartsStore', name: store.name, description, url: `${origin}/store/${id}`, ...(image && { image }),
      ...(store.governorate && { address: { '@type': 'PostalAddress', addressCountry: 'EG', addressRegion: store.governorate, addressLocality: store.city ?? '' } }) }, crumbs(origin, [[store.name, `/store/${id}`]])] },
    content: heading(store.name, description) + list(parts.map((p) => link(`/part/${p.id}`, `${p.title} - ${p.price} ج.م`))),
  });
}
