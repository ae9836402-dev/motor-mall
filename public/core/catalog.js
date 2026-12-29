// بعد أي تعديل على قطعة: نحدّث النسخة المحفوظة. { id } لقطعة، { all: true } للأدمن.
export async function touch(fb, body) {
  try {
    await fetch('/api/catalog', { method: 'POST', cache: 'no-store', headers: { Authorization: `Bearer ${await fb.authInstance.currentUser.getIdToken()}` }, body: JSON.stringify(body) });
  } catch (error) { console.warn(error); }
}
