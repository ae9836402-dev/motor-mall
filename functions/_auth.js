import { firebaseConfig } from '../public/src/config/firebase.js';

export async function uidFrom(request) {
  const idToken = request.headers.get('authorization')?.replace('Bearer ', '');
  if (!idToken) return null;
  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${firebaseConfig.apiKey}`,
    { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ idToken }) });
  return response.ok ? (await response.json()).users?.[0]?.localId ?? null : null;
}
