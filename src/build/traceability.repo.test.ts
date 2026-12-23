import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { extractCriteria, extractReferences, openTasks } from './traceability';
import { MANUAL_CRITERIA, PENDING_CRITERIA } from './traceability.manual';

// TEST-2 en el gate: un criterio nuevo en una spec sin test ni declaración manual rompe
// `pnpm test`. Lee el repo real.

const walk = (dir: string): string[] =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });

const specFiles = readdirSync('specs')
  .filter((dir) => /^\d{3}-/.test(dir))
  .map((dir) => join('specs', dir, 'spec.md'));
const criteria = specFiles.flatMap((file) => extractCriteria(readFileSync(file, 'utf8')));

const testFiles = ['src', 'tests', 'e2e']
  .flatMap(walk)
  .filter((file) => /\.(test|spec)\.tsx?$/.test(file))
  // Sus ejemplos usan ids reales y taparían huecos.
  .filter((file) => !file.endsWith('traceability.test.ts'));
const referenced = new Set(
  testFiles.flatMap((file) => [...extractReferences(readFileSync(file, 'utf8'))]),
);

describe('trazabilidad (000 tech §11)', () => {
  it('lee los criterios de las diecinueve specs activas', () => {
    expect(specFiles).toHaveLength(19);
    expect(criteria.length).toBeGreaterThanOrEqual(100);
  });

  it('cada criterio aparece en un test o está declarado manual', () => {
    const orphans = criteria.filter(
      (id) => !referenced.has(id) && !(id in MANUAL_CRITERIA) && !(id in PENDING_CRITERIA),
    );
    expect(orphans).toEqual([]);
  });

  // Un criterio pendiente es uno que la spec ya fija y su tarea todavía no implementó.
  it('los pendientes existen, ningún test los cita todavía y su tarea sigue abierta', () => {
    const open = openTasks(readFileSync('docs/ACTION_PLAN.md', 'utf8'));
    const entries = Object.entries(PENDING_CRITERIA);
    expect(entries.filter(([id]) => !criteria.includes(id))).toEqual([]);
    expect(entries.filter(([id]) => referenced.has(id))).toEqual([]);
    expect(entries.filter(([, task]) => !open.has(task))).toEqual([]);
  });

  it('las declaraciones manuales nombran criterios que existen', () => {
    expect(Object.keys(MANUAL_CRITERIA).filter((id) => !criteria.includes(id))).toEqual([]);
  });

  it('los tests no citan criterios inexistentes', () => {
    const prefixes = new Set(criteria.map((id) => id.split('-')[0]));
    const unknown = [...referenced].filter(
      (id) => prefixes.has(id.split('-')[0]) && !criteria.includes(id),
    );
    expect(unknown).toEqual([]);
  });
});
