// صفحات بروابط حقيقية لمحركات البحث: عنوان ووصف وبيانات منظمة ومحتوى ظاهر، ونفس التطبيق فوقها.
import { read } from './catalog.js';
import { defaults, parse } from '../../public/modules/categories/logic.js';

const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const restBase = (env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
export const categories = parse(defaults);
const plain = (v) => (v?.arrayValue ? (v.arrayValue.values ?? []).map(plain) : v?.integerValue !== undefined ? Number(v.integerValue) : v ? Object.values(v)[0] : undefined);
export const fromRest = (fields = {}) => Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, plain(v)]));

export function inject(html, { title, description, url, image, data, content }) {
  const tags = `<title>${escape(title)} | موتور مول</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(url)}">${image ? `\n<meta property="og:image" content="${escape(image)}">\n<meta name="twitter:card" content="summary_large_image">` : ''}${data ? `\n<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>` : ''}`;
  const page = html.replace(/<title>.*?<\/title>|<meta name="description"[^>]*>|<link rel="canonical"[^>]*>|<meta property="og:[^>]*>/g, '').replace('</head>', () => `${tags}\n</head>`);
  return content ? page.replace(/<div id="seo">[\s\S]*?<\/div>/, () => `<div id="seo">${content}</div>`) : page;
}

export const link = (href, text) => `<a href="${escape(href)}">${escape(text)}</a>`;
export const list = (items) => `<ul>${items.map((i) => `<li>${i}</li>`).join('')}</ul>`;
export const heading = (title, text = '') => `<h1>${escape(title)}</h1><p>${escape(text)}</p>`;
export const crumbs = (origin, trail) => ({ '@type': 'BreadcrumbList', itemListElement: [['الرئيسية', '/'], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: origin + path })) });

export async function respond({ request, env }, meta, status = 200) {
  const url = new URL(request.url);
  const asset = await env.ASSETS.fetch(new URL('/', url));
  const headers = new Headers(asset.headers);
  headers.delete('etag');
  if (!meta) return new Response(asset.body, { status, headers });
  headers.set('Cache-Control', 'public, max-age=300');
  return new Response(inject(await asset.text(), { ...meta, url: `${url.origin}${url.pathname}` }), { status, headers });
}

// من النسخة المحفوظة الأول (من غير أي قراءة Firestore)، وإلا قراءة واحدة.
export async function find(env, collection, id) {
  if (collection === 'parts' && env.KYC) {
    const saved = (await read(env).catch(() => null))?.parts.find((p) => p.id === id);
    if (saved) return { data: saved, status: 200 };
  }
  const res = await fetch(`${restBase(env)}/${collection}/${id}?key=${env.FIREBASE_API_KEY}`);
  if (!res.ok) return { status: res.status === 404 || res.status === 403 ? 404 : 200 };
  return { data: fromRest((await res.json()).fields), status: 200 };
}
export const validId = (id) => /^[A-Za-z0-9_-]{1,140}$/.test(id);
