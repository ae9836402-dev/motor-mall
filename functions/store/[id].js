import { seoPage } from '../_shared/seo.js';

export const onRequestGet = (context) => seoPage(context, 'stores', (f, origin) => ({
  title: f.name?.stringValue ?? '', description: (f.about?.stringValue ?? '').slice(0, 160),
  image: f.logo?.stringValue && `${origin}/api/image?key=${f.logo.stringValue}`,
}));
