// Tamaño del bundle de producción (INF-4): tabla markdown de los JS y CSS de dist/assets,
// en crudo y en gzip. En CI se agrega a $GITHUB_STEP_SUMMARY; en local se imprime.
// REL-1: presupuesto del total en gzip. Primera medición 341 kB, casi todo Firebase;
// el margen deja pasar parches del SDK pero no una dependencia nueva sin pensarla.
import { appendFileSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const dir = 'dist/assets';
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} kB`;
const BUDGET_GZIP = 360 * 1024;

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
  `Presupuesto: ${kb(BUDGET_GZIP)} en gzip.`,
  '',
].join('\n');

const summary = process.env.GITHUB_STEP_SUMMARY;
if (summary) appendFileSync(summary, table);
else console.log(table);

if (total.gzip > BUDGET_GZIP) {
  console.error(
    `El bundle pesa ${kb(total.gzip)} en gzip y el presupuesto es ${kb(BUDGET_GZIP)} (REL-1).`,
  );
  process.exitCode = 1;
}
