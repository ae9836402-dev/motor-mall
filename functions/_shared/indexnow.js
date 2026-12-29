const KEY = 'b8effa646efabb4bfedf526b585c5a6e';
export async function indexNow(origin, paths) {
  await fetch('https://api.indexnow.org/indexnow', { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: new URL(origin).host, key: KEY, urlList: paths.map((p) => origin + p) }) }).catch(() => {});
}
