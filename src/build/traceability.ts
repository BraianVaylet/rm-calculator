// TEST-2 (000 tech §11): cada criterio XXX-An de las specs apunta a un test o está
// declarado como verificación manual. Funciones puras: el test del repo y el script
// que genera docs/TRAZABILIDAD.md leen los archivos y se las pasan.

export const PREFIXES = [
  'FUN',
  'IDN',
  'CTA',
  'EJE',
  'REG',
  'CAL',
  'OFF',
  'APA',
  'GRA',
  'CAT',
  'EST',
  'STA',
  'MEJ',
  'INS',
  'ATL',
  'USO',
  'ACC',
  'LEC',
  'SER',
  'COM',
] as const;

/** Criterios definidos en un spec.md: ítems `- **XXX-An** — …`. */
export function extractCriteria(markdown: string): string[] {
  const ids = [...markdown.matchAll(/^\s*-\s+\*\*([A-Z]{3}-A\d+)\*\*/gm)].map((m) => m[1] ?? '');
  return [...new Set(ids)];
}

const HEAD = new RegExp(
  `\\b(${PREFIXES.join('|')})-A(\\d+)((?:(?:\\s*,\\s*|\\s+y\\s+|\\.\\.|–)A\\d+)*)`,
  'g',
);
const TAIL = /(\s*,\s*|\s+y\s+|\.\.|–)A(\d+)/g;

/** Criterios mencionados en un archivo de test, expandiendo listas y rangos. */
export function extractReferences(source: string): Set<string> {
  const found = new Set<string>();
  for (const [, prefix, first, tail = ''] of source.matchAll(HEAD)) {
    let previous = Number(first);
    found.add(`${prefix}-A${previous}`);
    for (const [, separator = '', number] of tail.matchAll(TAIL)) {
      const current = Number(number);
      const isRange = separator === '..' || separator === '–';
      for (let n = isRange ? previous + 1 : current; n <= current; n += 1) {
        found.add(`${prefix}-A${n}`);
      }
      previous = current;
    }
  }
  return found;
}

/** Tareas de docs/ACTION_PLAN.md pendientes (`[ ]`) o en curso (`[~]`), por su título. */
export function openTasks(markdown: string): Set<string> {
  const ids = [...markdown.matchAll(/^###\s+`\[[ ~]\]\s+([A-Z]+-\d+)`/gm)].map((m) => m[1] ?? '');
  return new Set(ids);
}
