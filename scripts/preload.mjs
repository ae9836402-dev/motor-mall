// يكتب في index.html قائمة ملفات الكود علشان المتصفح يحمّلها مع بعض. شغّله: npm run preload
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../public/', import.meta.url);
const walk = (dir) => readdirSync(new URL(dir, root), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}${e.name}/`) : e.name.endsWith('.js') && e.name !== 'boot.js' ? [`/${dir}${e.name}`] : []));
export const preloadTags = () => [...['app', 'auth', 'firestore'].map((n) => `https://www.gstatic.com/firebasejs/10.14.1/firebase-${n}.js`), ...['core/', 'config/', 'modules/'].flatMap(walk).sort()]
  .map((href) => `<link rel="modulepreload" href="${href}">`).join('\n');
export const apply = (html) => html.replace(/<!--preload-->[\s\S]*<!--\/preload-->/, () => `<!--preload-->\n${preloadTags()}\n<!--/preload-->`);

if (process.argv[1]?.endsWith('preload.mjs')) {
  const file = new URL('index.html', root);
  writeFileSync(file, apply(readFileSync(file, 'utf8')));
}
