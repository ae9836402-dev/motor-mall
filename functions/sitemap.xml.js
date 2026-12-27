import { restBase } from './_shared/seo.js';

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;
  const ids = async (collectionId, where) => {
    const res = await fetch(`${restBase(env)}:runQuery?key=${env.FIREBASE_API_KEY}`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId }], ...(where && { where }), limit: 1000 } }) });
    return res.ok ? (await res.json()).filter((r) => r.document).map((r) => r.document.name.split('/').pop()) : [];
  };
  const active = { fieldFilter: { field: { fieldPath: 'active' }, op: 'EQUAL', value: { booleanValue: true } } };
  const [parts, stores] = await Promise.all([ids('parts', active), ids('stores')]);
  const paths = ['', ...parts.map((id) => `part/${id}`), ...stores.map((id) => `store/${id}`)];
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((p) => `<url><loc>${origin}/${p}</loc></url>`).join('')}</urlset>`,
    { headers: { 'Content-Type': 'application/xml', 'Cache-Control': 'public, max-age=3600' } });
}
