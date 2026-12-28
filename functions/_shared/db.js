// Firestore من السيرفر بحساب الخدمة (متغير سري FIREBASE_SERVICE_ACCOUNT).
const b64url = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const json = (o) => b64url(new TextEncoder().encode(JSON.stringify(o)));

async function accessToken({ client_email, private_key }) {
  const der = Uint8Array.from(atob(private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign']);
  const now = Math.floor(Date.now() / 1000);
  const body = `${json({ alg: 'RS256', typ: 'JWT' })}.${json({ iss: client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 })}`;
  const signature = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(body));
  const res = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${body}.${b64url(new Uint8Array(signature))}` }) });
  if (!res.ok) throw new Error('auth');
  return (await res.json()).access_token;
}

export const encode = (v) => (typeof v === 'string' ? { stringValue: v } : typeof v === 'boolean' ? { booleanValue: v }
  : Number.isInteger(v) ? { integerValue: String(v) } : typeof v === 'number' ? { doubleValue: v } : { mapValue: { fields: fields(v) } });
export const fields = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, encode(v)]));
export const decode = (v) => ('integerValue' in v ? Number(v.integerValue) : 'mapValue' in v ? unfields(v.mapValue.fields) : Object.values(v)[0]);
const unfields = (f = {}) => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, decode(v)]));

export async function connect(env) {
  const headers = { Authorization: `Bearer ${await accessToken(JSON.parse(env.FIREBASE_SERVICE_ACCOUNT))}` };
  const root = `projects/${env.FIREBASE_PROJECT_ID}/databases/(default)/documents`;
  const base = 'https://firestore.googleapis.com/v1/';
  const name = (path) => `${root}/${path}`;
  return {
    name,
    async get(path) {
      const res = await fetch(base + name(path), { headers });
      if (res.status === 404) return null;
      if (!res.ok) throw new Error('read');
      const doc = await res.json();
      return { ...unfields(doc.fields), updateTime: doc.updateTime };
    },
    // كل الكتابات تنجح معًا أو تفشل معًا. guard: لو المستند اتغير من وقت قراءته تفشل.
    write(path, data, { guard, create, stamp } = {}) {
      return { update: { name: name(path), fields: fields(data) },
        ...(create ? { currentDocument: { exists: false } } : { updateMask: { fieldPaths: Object.keys(data) }, currentDocument: guard ? { updateTime: guard } : { exists: false } }),
        ...(stamp ? { updateTransforms: [{ fieldPath: stamp, setToServerValue: 'REQUEST_TIME' }] } : {}) };
    },
    async find(collection, field, value) {
      const all = [];
      for (let after = null; ;) {
        const res = await fetch(`${base}${root}:runQuery`, { method: 'POST', headers, body: JSON.stringify({ structuredQuery: {
          from: [{ collectionId: collection }], where: { fieldFilter: { field: { fieldPath: field }, op: 'EQUAL', value: encode(value) } },
          orderBy: [{ field: { fieldPath: '__name__' } }], ...(after ? { startAt: { values: [{ referenceValue: after }], before: false } } : {}), limit: 300 } }) });
        if (!res.ok) throw new Error('read');
        const docs = (await res.json()).filter((r) => r.document).map((r) => r.document);
        all.push(...docs.map((x) => ({ id: x.name.split('/').pop(), ...unfields(x.fields), updateTime: x.updateTime })));
        if (docs.length < 300) return all;
        after = docs.at(-1).name;
      }
    },
    async commit(writes) {
      const res = await fetch(`${base}${root}:commit`, { method: 'POST', headers, body: JSON.stringify({ writes }) });
      if (!res.ok) throw new Error('conflict');
    },
  };
}
