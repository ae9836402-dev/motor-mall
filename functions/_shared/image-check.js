// فحص مبدئي للصورة. النتيجة تنبيه للمراجعة فقط، وقد تخطئ.
import { connect } from './db.js';

const QUESTION = 'This is a photo uploaded to a car spare parts shop. Does it contain nudity, violence, weapons, drugs, hate symbols, or written phone numbers or contact details? Answer with one word: YES or NO.';
export const flagged = (answer) => /^\W*yes\b/i.test(String(answer));

export async function checkImage(env, bytes, type, key, uid) {
  if (!env.AI) return;
  try {
    let binary = '';
    const data = new Uint8Array(bytes);
    for (let i = 0; i < data.length; i += 32768) binary += String.fromCharCode(...data.subarray(i, i + 32768));
    const out = await env.AI.run(env.IMAGE_MODEL || '@cf/meta/llama-4-scout-17b-16e-instruct', {
      messages: [{ role: 'user', content: [{ type: 'text', text: QUESTION }, { type: 'image_url', image_url: { url: `data:${type};base64,${btoa(binary)}` } }] }],
      max_tokens: 5,
    });
    if (!flagged(out.response ?? out.choices?.[0]?.message?.content)) return;
    const db = await connect(env);
    await db.commit([db.write(`imageFlags/${key.split('/').pop()}`, { key, uid }, { create: true, stamp: 'createdAt' })]);
  } catch (error) { console.error(error.message); }
}
