// المدونة والإعلانات
import { el } from '../../shared/dom.js';
import { list } from '../../shared/db.js';
import { crudSection } from '../../shared/crud.js';

const published = { name: 'published', label: 'ظاهر', type: 'checkbox' };
export const contentAdmin = () => el('div', {},
  crudSection({ title: 'المدونة', collection: 'posts',
    fields: [{ name: 'name', label: 'العنوان' }, { name: 'body', label: 'المقال', type: 'textarea' }, published] }),
  crudSection({ title: 'الإعلانات', collection: 'ads', fields: [{ name: 'name', label: 'العنوان' },
    { name: 'image', label: 'الصورة', type: 'image' }, { name: 'link', label: 'الرابط (https)', optional: true }, published] }));

export async function blogPage() {
  const posts = await list('posts', 'published', true);
  return el('div', { className: 'block' }, el('h1', { textContent: 'المدونة' }),
    ...posts.map((p) => el('article', {}, el('h2', { textContent: p.name }), el('p', { className: 'post', textContent: p.body }))));
}

export async function adsBlock() {
  const ads = await list('ads', 'published', true);
  return el('div', { className: 'block' }, ...ads.map((a) => {
    const image = el('img', { src: a.image, alt: a.name, className: 'photo' });
    return a.link?.startsWith('https://') ? el('a', { href: a.link, rel: 'sponsored noopener', target: '_blank' }, image) : image;
  }));
}
