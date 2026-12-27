// رفع وعرض صور البطاقة عبر السيرفر.
const call = async (fb, query, options = {}) => {
  const token = await fb.authInstance.currentUser.getIdToken();
  const res = await fetch(`/api/kyc-image?${query}`, { ...options, headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return res;
};
export const upload = (fb, side, file) => call(fb, `side=${side}`, { method: 'POST', body: file });
export const imageUrl = async (fb, uid, side) => URL.createObjectURL(await (await call(fb, `uid=${uid}&side=${side}`)).blob());

export async function nationalId(fb, body) {
  const res = await fetch('/api/national-id', { method: 'POST', body: JSON.stringify(body), headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`national-id ${res.status}`);
  return res.json();
}
