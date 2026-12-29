import { indexNow } from '../_shared/indexnow.js';
import { userId } from './kyc-image.js';
import { connect } from '../_shared/db.js';
import { read, write, rebuild, patch, patchStore } from '../_shared/catalog.js';

export async function onRequestGet({ env }) {
  try {
    let snapshot = await read(env);
    if (!snapshot || (snapshot.hours && Date.now() - snapshot.builtAt > snapshot.hours * 36e5)) {
      // نجدد التاريخ الأول علشان الزيارات المتزامنة ما تعيدش القراءة كلها.
      if (snapshot) await write(env, { ...snapshot, builtAt: Date.now() });
      snapshot = await rebuild(env, await connect(env));
    }
    if (!snapshot.hours) return new Response(null, { status: 404 });
    return Response.json(snapshot, { headers: { 'Cache-Control': 'public, max-age=60' } });
  } catch (error) {
    console.error(error.message);
    return new Response(null, { status: 503 });
  }
}

export async function onRequestPost({ request, env }) {
  const token = request.headers.get('Authorization')?.replace('Bearer ', '');
  try {
    const uid = token && await userId(token, env);
    if (!uid) return new Response(null, { status: 401 });
    const { id, all, store } = await request.json();
    const db = await connect(env);
    if (all) {
      if (!(await db.get(`admins/${uid}`))) return new Response(null, { status: 403 });
      await rebuild(env, db);
    } else if (store) {
      if (!/^[A-Za-z0-9]{1,128}_[0-9]{1,3}$/.test(store)) return new Response(null, { status: 400 });
      await patchStore(env, db, store);
    } else {
      if (!/^[A-Za-z0-9]{1,128}$/.test(id ?? '')) return new Response(null, { status: 400 });
      await patch(env, db, id);
      await indexNow(new URL(request.url).origin, [`/part/${id}`]);
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error(error.message);
    return new Response(null, { status: 500 });
  }
}
