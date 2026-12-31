// وقت النشر: كل الكود في ملف واحد مضغوط. المصدر يفضل موديولات منفصلة.
import { build } from 'esbuild';
import { readFileSync, writeFileSync, rmSync } from 'node:fs';
import { basename } from 'node:path';

const root = new URL('../public/', import.meta.url).pathname;
rmSync(`${root}dist`, { recursive: true, force: true });
const { metafile } = await build({ entryPoints: [`${root}core/app.js`], bundle: true, format: 'esm', minify: true, outdir: `${root}dist`, entryNames: 'app-[hash]', external: ['https://*'], metafile: true, target: 'es2022', charset: 'utf8' });
const file = basename(Object.keys(metafile.outputs)[0]);
const html = readFileSync(`${root}index.html`, 'utf8');
const next = html
  .replace('src="/core/app.js"', `src="/dist/${file}"`)
  .replace(/<link rel="modulepreload" href="\/[^"]*">\n?/g, '');
if (next === html) throw new Error('index.html: سطر app.js مش موجود');
writeFileSync(`${root}index.html`, next);
console.log(`dist/${file}`);
