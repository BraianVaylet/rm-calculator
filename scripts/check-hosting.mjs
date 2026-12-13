// INF-5: verifica contra el emulador de Hosting (http://127.0.0.1:5000, sirviendo dist/) que
// las cabeceras de firebase.json se apliquen como se espera, incluido el orden de las reglas
// que se pisan. Corre en CI con `firebase emulators:exec --only hosting`.
import { readdirSync, readFileSync } from 'node:fs';

const BASE = 'http://127.0.0.1:5000';
const { hosting } = JSON.parse(readFileSync('firebase.json', 'utf8'));
const rule = (source) =>
  Object.fromEntries(
    hosting.headers.find((r) => r.source === source).headers.map((h) => [h.key, h.value]),
  );
const global = rule('**');
const asset = readdirSync('dist/assets').find((name) => name.endsWith('.js'));

const NO_CACHE = 'no-cache';
const cases = [
  ['/', NO_CACHE],
  ['/exercises/una-ruta-cualquiera', NO_CACHE],
  ['/sw.js', NO_CACHE],
  ['/manifest.webmanifest', NO_CACHE],
  ['/theme-init.js', NO_CACHE],
  [`/assets/${asset}`, rule('/assets/**')['Cache-Control']],
  ['/icons/icon-192.png', rule('/icons/**')['Cache-Control']],
];

const failures = [];
for (const [path, cacheControl] of cases) {
  const response = await fetch(BASE + path);
  if (response.status !== 200) failures.push(`${path}: status ${response.status}`);
  const expected = { ...global, 'Cache-Control': cacheControl };
  for (const [key, value] of Object.entries(expected)) {
    const actual = response.headers.get(key);
    if (actual !== value) failures.push(`${path}: ${key} = ${JSON.stringify(actual)}`);
  }
}

if (failures.length > 0) {
  console.error(`Cabeceras de Hosting incorrectas:\n${failures.join('\n')}`);
  process.exit(1);
}
console.log(`Cabeceras de Hosting OK en ${cases.length} rutas.`);
