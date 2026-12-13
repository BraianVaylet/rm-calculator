// TEST-2: genera docs/TRAZABILIDAD.md (criterio → archivos de test, y verificación manual).
// Usa las mismas funciones que el test del gate (Node 24 importa .ts sin compilar).
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { MANUAL_CRITERIA, PENDING_CRITERIA } from '../src/build/traceability.manual.ts';
import { extractCriteria, extractReferences } from '../src/build/traceability.ts';

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
const posix = (path) => path.replaceAll('\\', '/');

const testFiles = ['src', 'tests', 'e2e']
  .flatMap(walk)
  .filter((file) => /\.(test|spec)\.tsx?$/.test(file))
  // Sus ejemplos usan ids reales y taparían huecos.
  .filter((file) => !file.endsWith('traceability.test.ts'))
  .sort();
const filesById = new Map();
for (const file of testFiles) {
  for (const id of extractReferences(readFileSync(file, 'utf8'))) {
    filesById.set(id, [...(filesById.get(id) ?? []), posix(file)]);
  }
}

const lines = [
  '# Trazabilidad',
  '',
  'Cada criterio de aceptación apunta a los tests que lo citan, o a su verificación manual (`000 tech §11`).',
  '',
  '**Archivo generado** con `pnpm trace`: no se edita a mano. El gate lo hace cumplir con `src/build/traceability.repo.test.ts`. Las verificaciones manuales y los criterios pendientes (con su tarea abierta) se declaran en `src/build/traceability.manual.ts`.',
  '',
];
let total = 0;
let manual = 0;
let pending = 0;
for (const dir of readdirSync('specs').filter((d) => /^\d{3}-/.test(d))) {
  const spec = readFileSync(join('specs', dir, 'spec.md'), 'utf8');
  const title = spec.match(/^#\s+(.+)$/m)?.[1] ?? dir;
  lines.push(`## ${title}`, '', '| Criterio | Tests | Manual |', '| --- | --- | --- |');
  for (const id of extractCriteria(spec)) {
    total += 1;
    const task = PENDING_CRITERIA[id];
    if (task) pending += 1;
    const files =
      (filesById.get(id) ?? []).map((f) => `\`${f}\``).join('<br>') ||
      (task ? `_pendiente: ${task}_` : '—');
    const check = MANUAL_CRITERIA[id];
    if (check) manual += 1;
    lines.push(`| ${id} | ${files} | ${check ? `${check.what} _(${check.when})_` : ''} |`);
  }
  lines.push('');
}
lines.splice(
  4,
  0,
  `${total} criterios, ${manual} con una parte manual, ${pending} pendientes de implementar.`,
  '',
);

writeFileSync('docs/TRAZABILIDAD.md', lines.join('\n'));
console.log(
  `docs/TRAZABILIDAD.md: ${total} criterios, ${manual} con parte manual, ${pending} pendientes.`,
);
