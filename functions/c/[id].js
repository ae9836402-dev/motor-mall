// صفحة لكل قسم: /c/brakes
import { respond, heading, link, list, crumbs, categories } from '../_shared/seo.js';
import { read } from '../_shared/catalog.js';

export async function onRequestGet(context) {
  const category = categories.find((c) => c.id === context.params.id);
  if (!category) return respond(context, null, 404);
  const { origin } = new URL(context.request.url);
  const parts = context.env.KYC ? ((await read(context.env).catch(() => null))?.parts.filter((p) => p.category === category.id).slice(0, 100) ?? []) : [];
  const title = `قطع غيار ${category.ar} في مصر`;
  const description = `${title}: ${category.subs.join('، ')}. قارن الأسعار من تجار متعددين على موتور مول.`;
  return respond(context, {
    title, description,
    data: { '@context': 'https://schema.org', '@graph': [{ '@type': 'CollectionPage', name: title, description, url: `${origin}/c/${category.id}` }, crumbs(origin, [[category.ar, `/c/${category.id}`]])] },
    content: heading(title, description) + list(parts.map((p) => link(`/part/${p.id}`, `${p.title} - ${p.price} ج.م`))),
  });
}
