// صفحة مستقلة لكل قطعة ومتجر: نفس التطبيق مع عنوان ووصف وصورة خاصين.
const escape = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const restBase = (env) => `https://firestore.googleapis.com/v1/projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;

export function inject(html, { title, description, url, image }) {
  const tags = `<title>${escape(title)} | موتور مول</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${escape(url)}">
<meta property="og:title" content="${escape(title)}">
<meta property="og:description" content="${escape(description)}">
<meta property="og:url" content="${escape(url)}">${image ? `\n<meta property="og:image" content="${escape(image)}">` : ''}`;
  return html.replace(/<title>.*?<\/title>|<meta name="description"[^>]*>|<link rel="canonical"[^>]*>/g, '').replace('</head>', () => `${tags}\n</head>`);
}

export async function seoPage({ request, env, params }, collection, describe) {
  const url = new URL(request.url);
  const asset = await env.ASSETS.fetch(new URL('/', url));
  if (!/^[A-Za-z0-9_-]{1,140}$/.test(params.id)) return new Response(asset.body, { status: 404, headers: asset.headers });
  const res = await fetch(`${restBase(env)}/${collection}/${params.id}?key=${env.FIREBASE_API_KEY}`);
  if (!res.ok) return new Response(asset.body, { status: res.status === 404 || res.status === 403 ? 404 : 200, headers: asset.headers });
  const headers = new Headers(asset.headers);
  headers.delete('etag');
  headers.set('Cache-Control', 'public, max-age=300');
  const data = describe((await res.json()).fields ?? {}, url.origin);
  return new Response(inject(await asset.text(), { ...data, url: `${url.origin}${url.pathname}` }), { headers });
}
