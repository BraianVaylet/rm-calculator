import { describe, expect, it } from 'vitest';
import { extractCriteria, extractReferences, openTasks } from './traceability';

describe('extractCriteria', () => {
  it('toma los criterios definidos como ítems en negrita, en orden y sin repetir', () => {
    const md = [
      '## Criterios',
      '- **FUN-A1** — Toda pantalla…',
      '- **FUN-A10** — Ningún error…',
      'Texto que menciona FUN-A3 sin definirlo.',
      '- **FUN-A1** — repetido',
    ].join('\n');
    expect(extractCriteria(md)).toEqual(['FUN-A1', 'FUN-A10']);
  });
});

describe('extractReferences', () => {
  it('ids sueltos', () => {
    expect(extractReferences("it('CAL-A3: chips', …) // REG-A12")).toEqual(
      new Set(['CAL-A3', 'REG-A12']),
    );
  });

  it('listas con coma o «y» heredan el prefijo', () => {
    expect(extractReferences('// CTA-A2, A3 y A4 · OFF-A2 y A4')).toEqual(
      new Set(['CTA-A2', 'CTA-A3', 'CTA-A4', 'OFF-A2', 'OFF-A4']),
    );
  });

  it('rangos con «..» o guion largo', () => {
    expect(extractReferences('EJE-A3..A5 y APA-A7–A9')).toEqual(
      new Set(['EJE-A3', 'EJE-A4', 'EJE-A5', 'APA-A7', 'APA-A8', 'APA-A9']),
    );
  });

  it('no confunde otros prefijos ni números sueltos', () => {
    expect(extractReferences('R4, A5 suelto, DOM-1, FE-8, XXX-An')).toEqual(new Set());
  });
});

describe('extractReferences: prefijos de la v2', () => {
  it('reconoce GRA (008), CAT (009) y EST (010)', () => {
    expect(extractReferences('GRA-A1 · CAT-A2 y A3 · EST-A1..A2')).toEqual(
      new Set(['GRA-A1', 'CAT-A2', 'CAT-A3', 'EST-A1', 'EST-A2']),
    );
  });
});

describe('openTasks', () => {
  it('toma los ids de tareas pendientes o en curso, no los hechos', () => {
    const md = [
      '### `[x] DEC-4` · Decisiones',
      '### `[ ] DOM-9` · Redondeo',
      '### `[~] SEC-1` · Auditoría',
      '### `[ ] REL-2` 👤 · Producción',
      'Texto que menciona `[ ] FE-1` fuera de un título.',
    ].join('\n');
    expect(openTasks(md)).toEqual(new Set(['DOM-9', 'SEC-1', 'REL-2']));
  });
});
