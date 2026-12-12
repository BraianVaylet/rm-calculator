// Copia los CSS canónicos de design-system/ a src/styles/. Las copias no se
// editan a mano: src/styles/styles.test.ts falla si difieren del original.
import { copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const files = [
  ['design-system/tokens.css', 'src/styles/tokens.css'],
  ['design-system/components/bundle.css', 'src/styles/bundle.css'],
];

for (const [from, to] of files) {
  copyFileSync(`${root}${from}`, `${root}${to}`);
  console.log(`${from} → ${to}`);
}
