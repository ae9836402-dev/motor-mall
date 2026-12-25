import { getFirebase } from './firebase.js';

export async function uploadImage(file, secret = false) {
  const { auth } = await getFirebase();
  const response = await fetch(secret ? '/api/upload?private=1' : '/api/upload', { method: 'POST', body: file, headers: {
    authorization: `Bearer ${await auth.currentUser.getIdToken()}`, 'content-type': file.type } });
  if (!response.ok) throw new Error('upload-failed');
  return (await response.json()).url;
}
