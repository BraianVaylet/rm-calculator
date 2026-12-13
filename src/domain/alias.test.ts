import { describe, expect, it } from 'vitest';
import { aliasFromProfile } from './alias';
import { aliasSchema } from './schemas';

// IDN-A10
describe('aliasFromProfile', () => {
  it('usa el nombre de Google tal cual si es válido', () => {
    expect(aliasFromProfile('Ana Pérez', 'a@x.com')).toBe('Ana Pérez');
  });

  it('sin nombre usa lo que va antes del @', () => {
    expect(aliasFromProfile(null, 'juan.cruz@gmail.com')).toBe('juan.cruz');
    expect(aliasFromProfile('   ', 'juan.cruz@gmail.com')).toBe('juan.cruz');
  });

  it('recorta a 40 caracteres', () => {
    expect(aliasFromProfile('a'.repeat(50), null)).toBe('a'.repeat(40));
  });

  it('elimina emojis y símbolos antes de recortar y colapsa espacios', () => {
    expect(aliasFromProfile('💪 Ana   ❤️ Pérez!!', null)).toBe('Ana Pérez');
  });

  it('no deja espacios en el extremo después de recortar', () => {
    expect(aliasFromProfile(`${'a'.repeat(39)} b`, null)).toBe('a'.repeat(39));
  });

  it('no corta una letra astral a la mitad (par sustituto UTF-16)', () => {
    const alias = aliasFromProfile(`${'a'.repeat(39)}\u{1D49C}\u{1D49C}`, null);
    expect(alias).toBe('a'.repeat(39));
  });

  it('normaliza a NFC: una tilde combinada cuenta como una letra', () => {
    const decomposed = 'Jose\u0301'; // "José" con tilde combinante
    expect(aliasFromProfile(decomposed, null)).toBe('José');
  });

  it('cae en "Atleta" si queda con menos de 2 caracteres', () => {
    expect(aliasFromProfile(null, 'a@x.com')).toBe('Atleta');
    expect(aliasFromProfile('🔥🔥', null)).toBe('Atleta');
    expect(aliasFromProfile(null, null)).toBe('Atleta');
  });

  it.each([
    ['Ana Pérez', 'a@x.com'],
    ['💪💪 x', 'juan@x.com'],
    [null, '!!!@x.com'],
    ['a'.repeat(80), null],
  ])('siempre devuelve un alias válido para el esquema (%s, %s)', (name, email) => {
    expect(aliasSchema.safeParse(aliasFromProfile(name, email)).success).toBe(true);
  });
});
