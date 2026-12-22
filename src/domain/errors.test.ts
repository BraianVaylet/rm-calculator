import { describe, expect, it } from 'vitest';
import { AppError, type ErrorCode, fromZodError, isAppError, toAppError } from './errors';
import { registerSchema } from './schemas';

describe('AppError', () => {
  it.each<[ErrorCode, string]>([
    ['VALIDATION', 'Revisá los datos ingresados.'],
    ['EMAIL_TAKEN', 'Ya existe una cuenta con ese email.'],
    ['BAD_CREDENTIALS', 'Email o contraseña incorrectos.'],
    ['NETWORK', 'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.'],
    ['CANCELLED', 'Se canceló el inicio de sesión.'],
    ['RATE_LIMITED', 'Demasiados intentos. Esperá unos minutos.'],
    ['REAUTH_REQUIRED', 'Por seguridad, volvé a identificarte para continuar.'],
    [
      'USE_ORIGINAL_METHOD',
      'Ya tenés una cuenta con ese email. Entrá con el método que usaste al registrarte.',
    ],
    [
      'LAST_ENTRY',
      'Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo.',
    ],
    ['SYNC_FAILED', 'No pudimos guardar un cambio. Revisá los datos y probá de nuevo.'],
    ['CATALOG_READ_ONLY', 'Este ejercicio lo carga el profe: solo podés registrar tus marcas.'],
    ['ACCESS_CODE', 'El código no es correcto. Pedile el actual a tu profe.'],
    ['ACCESS_REQUIRED', 'Para ver los ejercicios del box necesitás el código de acceso.'],
    ['ERROR', 'Ocurrió un error inesperado.'],
  ])('%s lleva el mensaje literal del catálogo', (code, message) => {
    const error = new AppError(code);
    expect(error.code).toBe(code);
    expect(error.message).toBe(message);
    expect(error).toBeInstanceOf(Error);
  });

  it('EMAIL_TAKEN también marca el campo email (000 tech §5)', () => {
    expect(new AppError('EMAIL_TAKEN').fields).toEqual({
      email: ['Ya existe una cuenta con ese email.'],
    });
  });

  it('ACCESS_CODE también marca el campo código (016 tech §3)', () => {
    expect(new AppError('ACCESS_CODE').fields).toEqual({
      code: ['El código no es correcto. Pedile el actual a tu profe.'],
    });
  });

  it('conserva los errores de campo que recibe', () => {
    expect(new AppError('VALIDATION', { name: ['Ingresá un nombre'] }).fields).toEqual({
      name: ['Ingresá un nombre'],
    });
  });
});

describe('fromZodError', () => {
  it('agrupa los mensajes por campo en un VALIDATION', () => {
    const result = registerSchema.safeParse({
      alias: 'a',
      email: 'x',
      password: '12345678',
      confirm: '1',
    });
    if (result.success) throw new Error('debía fallar');

    const error = fromZodError(result.error);

    expect(error.code).toBe('VALIDATION');
    expect(error.fields).toEqual({
      alias: ['Entre 2 y 40 caracteres'],
      email: ['Ingresá un email válido'],
      confirm: ['Las contraseñas no coinciden'],
    });
  });
});

describe('toAppError', () => {
  it('devuelve el mismo AppError si ya lo es', () => {
    const original = new AppError('LAST_ENTRY');
    expect(toAppError(original)).toBe(original);
  });

  it.each([new Error('boom interno'), 'texto', undefined, { code: 'permission-denied' }])(
    'nunca muestra un error técnico crudo (FUN-A10): %s',
    (raw) => {
      const error = toAppError(raw);
      expect(error.code).toBe('ERROR');
      expect(error.message).toBe('Ocurrió un error inesperado.');
    },
  );
});

describe('isAppError', () => {
  it('distingue AppError de cualquier otro valor', () => {
    expect(isAppError(new AppError('NETWORK'))).toBe(true);
    expect(isAppError(new Error('x'))).toBe(false);
    expect(isAppError({ code: 'NETWORK', message: 'x' })).toBe(false);
  });
});
