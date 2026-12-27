const auth = async (fb) => ({ Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` });
const call = async (fb, url, options = {}) => {
  const res = await fetch(url, { ...options, headers: await auth(fb) });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res;
};
export const upload = async (fb, file) => (await (await call(fb, '/api/proof', { method: 'POST', body: file })).json()).key;
export const imageUrl = async (fb, key) => URL.createObjectURL(await (await call(fb, `/api/proof?key=${key}`)).blob());
export const release = (fb, seller) => call(fb, '/api/order', { method: 'POST', body: JSON.stringify({ action: 'release', seller }) }).catch((error) => console.error(error));
