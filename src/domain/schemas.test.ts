import { describe, expect, it } from 'vitest';
import type * as z from 'zod/mini';
import { LIMITS } from './limits';
import {
  accessCodeSchema,
  accessInputSchema,
  aliasSchema,
  commentSchema,
  createExerciseSchema,
  emailSchema,
  entryInputSchema,
  exerciseMetaSchema,
  exerciseNameSchema,
  isoDateSchema,
  loginSchema,
  observacionSchema,
  passwordSchema,
  registerSchema,
  repsSchema,
  rmKgSchema,
} from './schemas';

function errorOf(schema: z.ZodMiniType, value: unknown): string | undefined {
  const result = schema.safeParse(value);
  return result.success ? undefined : result.error.issues[0]?.message;
}

function fieldErrors(schema: z.ZodMiniType, value: unknown): Record<string, string | undefined> {
  const result = schema.safeParse(value);
  if (result.success) return {};
  const out: Record<string, string | undefined> = {};
  for (const issue of result.error.issues) {
    const key = String(issue.path[0]);
    out[key] ??= issue.message;
  }
  return out;
}

describe('aliasSchema', () => {
  it('recorta espacios y acepta entre 2 y 40', () => {
    expect(aliasSchema.parse('  Ana  ')).toBe('Ana');
    expect(aliasSchema.parse('a'.repeat(LIMITS.alias.max))).toHaveLength(40);
  });

  it('rechaza menos de 2 o más de 40', () => {
    expect(errorOf(aliasSchema, ' a ')).toBe('Entre 2 y 40 caracteres');
    expect(errorOf(aliasSchema, 'a'.repeat(41))).toBe('Entre 2 y 40 caracteres');
  });

  it('rechaza caracteres no permitidos', () => {
    expect(errorOf(aliasSchema, 'Ana!')).toBe(
      'Solo letras, números, espacios, punto, guion y guion bajo',
    );
  });
});

describe('emailSchema', () => {
  it('normaliza con trim y minúsculas', () => {
    expect(emailSchema.parse(' Ana@Mail.com ')).toBe('ana@mail.com');
  });

  it('rechaza un email inválido', () => {
    expect(errorOf(emailSchema, 'ana@')).toBe('Ingresá un email válido');
  });
});

describe('passwordSchema', () => {
  it('acepta de 8 a 128 caracteres', () => {
    expect(passwordSchema.safeParse('a'.repeat(8)).success).toBe(true);
    expect(passwordSchema.safeParse('a'.repeat(128)).success).toBe(true);
  });

  it('rechaza 7 y 129', () => {
    expect(errorOf(passwordSchema, 'a'.repeat(7))).toBe('Entre 8 y 128 caracteres');
    expect(errorOf(passwordSchema, 'a'.repeat(129))).toBe('Entre 8 y 128 caracteres');
  });
});

describe('registerSchema', () => {
  const valid = { alias: 'Ana', email: 'ana@mail.com', password: '12345678', confirm: '12345678' };

  it('acepta datos válidos y normaliza el email', () => {
    expect(registerSchema.parse({ ...valid, email: 'ANA@mail.com' })).toEqual({
      alias: 'Ana',
      email: 'ana@mail.com',
      password: '12345678',
      confirm: '12345678',
    });
  });

  it('marca la confirmación distinta en el campo confirm', () => {
    expect(fieldErrors(registerSchema, { ...valid, confirm: '87654321' })).toEqual({
      confirm: 'Las contraseñas no coinciden',
    });
  });

  it('reporta todos los campos inválidos a la vez (001 tech §3)', () => {
    const errors = fieldErrors(registerSchema, {
      alias: 'a',
      email: 'x',
      password: '1',
      confirm: '2',
    });
    expect(Object.keys(errors).sort()).toEqual(['alias', 'confirm', 'email', 'password']);
  });
});

describe('loginSchema', () => {
  it('exige contraseña sin revelar reglas de longitud', () => {
    expect(fieldErrors(loginSchema, { email: 'ana@mail.com', password: '' })).toEqual({
      password: 'Ingresá tu contraseña',
    });
    expect(loginSchema.safeParse({ email: 'ana@mail.com', password: '1' }).success).toBe(true);
  });
});

describe('exerciseNameSchema', () => {
  it('recorta y acepta de 1 a 60', () => {
    expect(exerciseNameSchema.parse('  Clean ')).toBe('Clean');
    expect(exerciseNameSchema.safeParse('a'.repeat(60)).success).toBe(true);
  });

  it('rechaza vacío y 61', () => {
    expect(errorOf(exerciseNameSchema, '   ')).toBe('Ingresá un nombre');
    expect(errorOf(exerciseNameSchema, 'a'.repeat(61))).toBe('Máximo 60 caracteres');
  });
});

describe('rmKgSchema', () => {
  it.each([0.5, 100, 1000])('acepta %s', (value) => {
    expect(rmKgSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    [0, 'Ingresá un número mayor a 0'],
    [-1, 'Ingresá un número mayor a 0'],
    [1000.01, 'Valor fuera de rango'],
    [Number.NaN, 'Ingresá un número mayor a 0'],
    [Number.POSITIVE_INFINITY, 'Ingresá un número mayor a 0'],
  ])('rechaza %s', (value, message) => {
    expect(errorOf(rmKgSchema, value)).toBe(message);
  });
});

describe('repsSchema', () => {
  it.each([1, 12, 1000])('acepta %s', (value) => {
    expect(repsSchema.safeParse(value).success).toBe(true);
  });

  it.each([
    [0, 'Ingresá un número entero mayor a 0'],
    [2.5, 'Ingresá un número entero mayor a 0'],
    [1001, 'Valor fuera de rango'],
  ])('rechaza %s', (value, message) => {
    expect(errorOf(repsSchema, value)).toBe(message);
  });
});

describe('isoDateSchema', () => {
  it('distingue formato inválido de fecha inexistente', () => {
    expect(isoDateSchema.safeParse('2024-02-29').success).toBe(true);
    expect(errorOf(isoDateSchema, '2026-1-01')).toBe('Formato de fecha inválido');
    expect(errorOf(isoDateSchema, '2026-02-29')).toBe('Fecha inexistente');
  });
});

describe('commentSchema y observacionSchema', () => {
  it('vacío o solo espacios se guarda como null', () => {
    expect(commentSchema.parse('   ')).toBeNull();
    expect(commentSchema.parse(undefined)).toBeNull();
    expect(commentSchema.parse(null)).toBeNull();
    expect(observacionSchema.parse('')).toBeNull();
  });

  it('recorta y respeta el máximo', () => {
    expect(commentSchema.parse(' con cinturón ')).toBe('con cinturón');
    expect(commentSchema.safeParse('a'.repeat(300)).success).toBe(true);
    expect(errorOf(commentSchema, 'a'.repeat(301))).toBe('Máximo 300 caracteres');
    expect(observacionSchema.safeParse('a'.repeat(500)).success).toBe(true);
    expect(errorOf(observacionSchema, 'a'.repeat(501))).toBe('Máximo 500 caracteres');
  });
});

describe('entryInputSchema', () => {
  it('deja rmKg y reps opcionales: la obligatoriedad depende del modo', () => {
    expect(entryInputSchema.parse({ date: '2026-06-10' })).toEqual({
      rmKg: null,
      reps: null,
      date: '2026-06-10',
      comment: null,
    });
  });

  it('valida límites de cada campo', () => {
    expect(
      fieldErrors(entryInputSchema, {
        rmKg: 0,
        reps: 1.5,
        date: '2026-02-30',
        comment: 'a'.repeat(301),
      }),
    ).toEqual({
      rmKg: 'Ingresá un número mayor a 0',
      reps: 'Ingresá un número entero mayor a 0',
      date: 'Fecha inexistente',
      comment: 'Máximo 300 caracteres',
    });
  });
});

describe('exerciseMetaSchema', () => {
  it('normaliza la observación vacía a null', () => {
    expect(exerciseMetaSchema.parse({ gimnastico: true, observacion: ' ', dolor: false })).toEqual({
      gimnastico: true,
      observacion: null,
      dolor: false,
    });
  });
});

describe('createExerciseSchema (003 tech §4)', () => {
  const valid = {
    name: '  Clean  ',
    gimnastico: false,
    observacion: ' ',
    dolor: false,
    entry: { rmKg: 72.5, date: '2026-06-10', comment: '' },
  };

  it('normaliza nombre, observación y registro', () => {
    expect(createExerciseSchema.parse(valid)).toEqual({
      name: 'Clean',
      gimnastico: false,
      observacion: null,
      dolor: false,
      entry: { rmKg: 72.5, reps: null, date: '2026-06-10', comment: null },
    });
  });

  it('marca los errores con la ruta del campo, también dentro del registro', () => {
    const result = createExerciseSchema.safeParse({
      ...valid,
      name: ' ',
      entry: { ...valid.entry, date: '2026-02-30' },
    });
    expect(result.success).toBe(false);
    const paths = result.error?.issues.map((i) => i.path.join('.'));
    expect(paths).toEqual(expect.arrayContaining(['name', 'entry.date']));
  });

  it('rechaza campos extra (esquema estricto)', () => {
    expect(createExerciseSchema.safeParse({ ...valid, extra: 1 }).success).toBe(false);
  });
});

describe('accessCodeSchema (ACC-A4)', () => {
  it('ACC-A4: acepta minúsculas y espacios, y guarda mayúsculas sin espacios', () => {
    expect(accessCodeSchema.parse(' abc 23d ')).toBe('ABC23D');
  });

  it('ACC-A4: vacío pide el código', () => {
    expect(errorOf(accessCodeSchema, '')).toBe('Ingresá el código');
    expect(errorOf(accessCodeSchema, '   ')).toBe('Ingresá el código');
  });

  it.each([
    ['A'.repeat(LIMITS.accessCode.min), undefined],
    ['A'.repeat(LIMITS.accessCode.min - 1), 'Entre 6 y 20 letras o números'],
    ['A'.repeat(LIMITS.accessCode.max), undefined],
    ['A'.repeat(LIMITS.accessCode.max + 1), 'Entre 6 y 20 letras o números'],
    ['ABC-23', 'Entre 6 y 20 letras o números'],
    ['ÑANDU2', 'Entre 6 y 20 letras o números'],
  ])('%s → %s', (code, error) => {
    expect(errorOf(accessCodeSchema, code)).toBe(error);
  });
});

describe('accessInputSchema (ACC-A11)', () => {
  it('ACC-A11: el comentario es opcional, se recorta y vacío queda en null', () => {
    const parse = (message?: string) => accessInputSchema.parse({ code: 'abc23d', message });
    expect(parse()).toEqual({ code: 'ABC23D', message: null });
    expect(parse('   ')).toEqual({ code: 'ABC23D', message: null });
    expect(parse(' Está en la pizarra ')).toEqual({
      code: 'ABC23D',
      message: 'Está en la pizarra',
    });
  });

  it('ACC-A11: el comentario tiene un máximo', () => {
    const at = (length: number) => ({ code: 'ABC23D', message: 'a'.repeat(length) });
    expect(fieldErrors(accessInputSchema, at(LIMITS.accessMessage.max))).toEqual({});
    expect(fieldErrors(accessInputSchema, at(LIMITS.accessMessage.max + 1))).toEqual({
      message: 'Máximo 300 caracteres',
    });
  });
});
