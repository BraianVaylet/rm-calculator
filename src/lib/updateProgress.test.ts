import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  saveUpdateMark,
  simulatedProgress,
  takeUpdateMark,
  versionFingerprint,
} from './updateProgress';

// APA-A11 (007 tech §5.1): progresoSimulado(ms) = ms ≥ 2500 ? 100 : floor((1 − (1 − ms/2500)³) × 100).
describe('simulatedProgress (APA-A11)', () => {
  it.each([
    [0, 0],
    [100, 11],
    [1250, 87],
    [2499, 99],
    [2500, 100],
    [9000, 100],
    [-100, 0],
  ])('%i ms → %i %%', (ms, expected) => {
    expect(simulatedProgress(ms)).toBe(expected);
  });

  it('nunca muestra 100 antes de tiempo ni retrocede', () => {
    let previous = -1;
    for (let ms = 0; ms < 2500; ms += 100) {
      const value = simulatedProgress(ms);
      expect(value).toBeLessThan(100);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
  });
});

describe('versionFingerprint (APA-A11: huella = src del script de entrada)', () => {
  it('es el atributo src tal cual del <script type="module">, no la URL absoluta', () => {
    const doc = document.implementation.createHTMLDocument();
    doc.head.innerHTML =
      '<script src="/theme-init.js"></script><script type="module" crossorigin src="/assets/index-a1b2.js"></script>';
    expect(versionFingerprint(doc)).toBe('/assets/index-a1b2.js');
  });

  it('sin script de entrada, vacía', () => {
    expect(versionFingerprint(document.implementation.createHTMLDocument())).toBe('');
  });
});

describe('marca de actualización en sessionStorage (bv-update-from)', () => {
  afterEach(() => sessionStorage.clear());

  it('se guarda, se lee una sola vez y se consume', () => {
    saveUpdateMark('/assets/index-a1b2.js');
    expect(sessionStorage.getItem('bv-update-from')).toBe('/assets/index-a1b2.js');
    expect(takeUpdateMark()).toBe('/assets/index-a1b2.js');
    expect(takeUpdateMark()).toBeNull();
  });

  it('sin almacenamiento no rompe: guardar no tira y leer da null', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('SecurityError');
    });
    expect(() => saveUpdateMark('x')).not.toThrow();
    expect(takeUpdateMark()).toBeNull();
  });
});
