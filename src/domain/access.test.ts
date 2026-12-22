import { describe, expect, it } from 'vitest';
import {
  type Access,
  type AccessStatus,
  accessStatus,
  generateAccessCode,
  nextAccess,
} from './access';
import { ACCESS_CODE_PATTERN, LIMITS } from './limits';

// Reglas puras del código de acceso (DOM-17, spec 016).

const published = (version: number, message: string | null = null) => ({ version, message });

describe('accessStatus (ACC-A1, A5, A7)', () => {
  it.each<[string, ReturnType<typeof published> | null, number | null, AccessStatus]>([
    ['sin código publicado', null, null, { state: 'open' }],
    ['sin código publicado, con uno viejo cargado', null, 5, { state: 'open' }],
    ['cargó el vigente', published(5), 5, { state: 'granted' }],
    ['nunca cargó ninguno', published(5), null, { state: 'required', message: null }],
    [
      'cargó el anterior',
      published(5, 'En recepción'),
      4,
      { state: 'required', message: 'En recepción' },
    ],
    // Si se borran los documentos desde la consola y se publica con el reloj atrasado.
    ['cargó uno de número mayor', published(5), 6, { state: 'required', message: null }],
  ])('%s', (_, current, own, expected) => {
    expect(accessStatus(current, own)).toEqual(expected);
  });
});

describe('nextAccess (ACC-A6)', () => {
  const required: Access = { state: 'required', message: 'En recepción' };
  it.each<[string, AccessStatus | null, Access, Access]>([
    ['abierta', { state: 'open' }, { state: 'checking' }, { state: 'allowed' }],
    ['habilitado', { state: 'granted' }, { state: 'checking' }, { state: 'allowed' }],
    ['habilitado desde otro dispositivo', { state: 'granted' }, required, { state: 'allowed' }],
    [
      'le falta',
      { state: 'required', message: null },
      { state: 'allowed' },
      { state: 'required', message: null },
    ],
    ['sin señal, ya habilitado: entra igual', null, { state: 'allowed' }, { state: 'allowed' }],
    ['sin señal, ya se le pedía: se le sigue pidiendo', null, required, required],
    ['sin señal y sin saber nada: entra', null, { state: 'checking' }, { state: 'allowed' }],
  ])('%s', (_, check, last, expected) => {
    expect(nextAccess(check, last)).toEqual(expected);
  });
});

describe('generateAccessCode (ACC-A11)', () => {
  it('ACC-A11: tiene el mínimo de caracteres y nunca uno que se confunda', () => {
    for (let i = 0; i < 500; i++) {
      const code = generateAccessCode();
      expect(code).toHaveLength(LIMITS.accessCode.min);
      expect(code).toMatch(ACCESS_CODE_PATTERN);
      expect(code).not.toMatch(/[01OIL]/);
    }
  });

  it('ACC-A11: descarta los bytes que harían salir a unos caracteres más que a otros', () => {
    // 31 caracteres: 248 = 31 × 8 es el primero que sobra.
    const batches = [
      [255, 248, 0, 30, 31, 247],
      [61, 62, 1, 2, 3, 4],
    ];
    const code = generateAccessCode((bytes) => {
      bytes.set(batches.shift() ?? []);
      return bytes;
    });
    expect(code).toBe('A9A99A');
  });
});
