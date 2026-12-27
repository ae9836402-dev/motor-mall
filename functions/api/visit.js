// عداد زيارات يومي من غير أي بيانات عن الزائر.
import { connect } from '../_shared/db.js';

export async function onRequestPost({ env }) {
  try {
    const db = await connect(env);
    await db.commit([{ transform: { document: db.name(`visits/${new Date().toISOString().slice(0, 10)}`), fieldTransforms: [{ fieldPath: 'count', increment: { integerValue: '1' } }] } }]);
  } catch (error) { console.error(error.message); }
  return new Response(null, { status: 204 });
}
