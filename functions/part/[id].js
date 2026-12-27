import { seoPage } from '../_shared/seo.js';

export const onRequestGet = (context) => seoPage(context, 'parts', (f, origin) => {
  const price = f.price?.integerValue ?? f.price?.doubleValue ?? '';
  const image = f.images?.arrayValue?.values?.[0]?.stringValue;
  return { title: f.title?.stringValue ?? '', description: `${price} ج.م · ${f.description?.stringValue ?? ''}`.slice(0, 160), image: image && `${origin}/api/image?key=${image}` };
});
