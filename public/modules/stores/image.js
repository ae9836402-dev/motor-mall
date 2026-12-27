export async function uploadImage(fb, file) {
  const res = await fetch('/api/image', { method: 'POST', body: file, headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` } });
  if (!res.ok) throw new Error(`upload ${res.status}`);
  return (await res.json()).key;
}
