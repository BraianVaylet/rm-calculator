// Tamaño del bundle de producción (INF-4): tabla markdown de los JS y CSS de dist/assets,
// en crudo y en gzip. En CI se agrega a $GITHUB_STEP_SUMMARY; en local se imprime.
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = 'dist/assets';
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;

const rows = readdirSync(dir)
  .filter((name) => /\.(js|css)$/.test(name))
  .map((name) => {
    const content = readFileSync(join(dir, name));
    return { name, raw: content.length, gzip: gzipSync(content).length };
  })
  .sort((a, b) => b.gzip - a.gzip);

const total = rows.reduce((sum, row) => ({ raw: sum.raw + row.raw, gzip: sum.gzip + row.gzip }), {
  raw: 0,
  gzip: 0,
});

const table = [
  '### Tamaño del bundle',
  '',
  '| Archivo | Crudo | gzip |',
  '| --- | ---: | ---: |',
  ...rows.map((row) => `| \`${row.name}\` | ${kb(row.raw)} | ${kb(row.gzip)} |`),
  `| **Total** | **${kb(total.raw)}** | **${kb(total.gzip)}** |`,
  '',
].join('\n');

const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, table);
else console.log(table);
