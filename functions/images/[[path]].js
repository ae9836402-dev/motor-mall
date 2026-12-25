// عرض الصور المحفوظة
export async function onRequestGet({ params, env }) {
  const key = [params.path].flat().join('/');
  const file = key.startsWith('private/') ? null : await env.IMAGES.get(key);
  if (!file) return new Response('not found', { status: 404 });
  return new Response(file.body, { headers: {
    'content-type': file.httpMetadata.contentType,
    'x-content-type-options': 'nosniff',
    'cache-control': 'public, max-age=31536000, immutable' } });
}
