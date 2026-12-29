import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import viteConfig from '../../vite.config.ts?raw';
import { RE2JS } from './re2jsNative';

// REL-1: el bundle lleva este reemplazo en lugar de `re2js` (vite.config.ts).
describe('re2jsNative · lo que Firestore usa de re2js', () => {
  it('`matches` exige que coincida el texto entero', () => {
    expect(RE2JS.compile('back.*').matches('back squat')).toBe(true);
    expect(RE2JS.compile('squat').matches('back squat')).toBe(false);
    expect(RE2JS.compile('a|ab').matches('ab')).toBe(true);
  });

  it('`test` acepta una coincidencia parcial', () => {
    expect(RE2JS.compile('squat').test('back squat')).toBe(true);
    expect(RE2JS.compile('^squat').test('back squat')).toBe(false);
  });

  it('un patrón inválido lanza al compilar, y Firestore lo informa como error', () => {
    expect(() => RE2JS.compile('(')).toThrow();
  });
});

describe('re2js · contrato con el Firestore instalado', () => {
  // El build ESM de navegador, que es el que entra al bundle.
  const require = createRequire(import.meta.url);
  const firestore = createRequire(require.resolve('firebase/firestore')).resolve(
    '@firebase/firestore',
  );
  const dist = dirname(firestore);
  const entry = readFileSync(join(dist, 'index.esm.js'), 'utf8');
  const common = entry.match(/from '\.\/(common-[\w-]+\.esm\.js)'/)?.[1] ?? '';
  const code = entry + readFileSync(join(dist, common), 'utf8');

  it('solo llama a `RE2JS.compile`, tres veces y en los operadores de texto', () => {
    // Si un Firebase nuevo cambia esto, hay que revisar el reemplazo antes de subirlo.
    expect(code.match(/\bRE2JS\b(?!\s*\})/g)).toHaveLength(3);
    expect(code.match(/\bRE2JS\.compile\(/g)).toHaveLength(3);
  });

  it('el build usa el reemplazo', () => {
    expect(viteConfig).toMatch(/\bre2js: .*'\.\/src\/build\/re2jsNative\.ts'/);
  });
});
