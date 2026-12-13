import { describe, expect, it } from 'vitest';
import { AppError } from '../../domain/errors';
import { mapAuthError } from './authErrors';

const fb = (code: string) => Object.assign(new Error(`Firebase: (${code})`), { code });

describe('mapAuthError (000 tech §5, 001 tech §5)', () => {
  it.each([
    ['auth/invalid-credential', 'BAD_CREDENTIALS'],
    ['auth/wrong-password', 'BAD_CREDENTIALS'],
    ['auth/user-not-found', 'BAD_CREDENTIALS'],
    ['auth/invalid-login-credentials', 'BAD_CREDENTIALS'],
    ['auth/email-already-in-use', 'EMAIL_TAKEN'],
    ['auth/account-exists-with-different-credential', 'USE_ORIGINAL_METHOD'],
    ['auth/credential-already-in-use', 'USE_ORIGINAL_METHOD'],
    ['auth/too-many-requests', 'RATE_LIMITED'],
    ['auth/network-request-failed', 'NETWORK'],
    ['auth/popup-closed-by-user', 'CANCELLED'],
    ['auth/cancelled-popup-request', 'CANCELLED'],
    ['auth/user-cancelled', 'CANCELLED'],
    ['auth/requires-recent-login', 'REAUTH_REQUIRED'],
    ['auth/user-token-expired', 'REAUTH_REQUIRED'],
    ['auth/internal-error', 'ERROR'],
  ])('%s → %s', (code, expected) => {
    expect(mapAuthError(fb(code)).code).toBe(expected);
  });

  // IDN-A12
  it('email inexistente y contraseña mala dan exactamente el mismo error (sin enumeración)', () => {
    const a = mapAuthError(fb('auth/user-not-found'));
    const b = mapAuthError(fb('auth/wrong-password'));
    expect([a.code, a.message, a.fields]).toEqual([b.code, b.message, b.fields]);
  });

  it('contraseña débil o email inválido son errores de campo', () => {
    expect(mapAuthError(fb('auth/weak-password'))).toMatchObject({
      code: 'VALIDATION',
      fields: { password: [expect.any(String)] },
    });
    expect(mapAuthError(fb('auth/invalid-email'))).toMatchObject({
      code: 'VALIDATION',
      fields: { email: ['Ingresá un email válido'] },
    });
  });

  it('EMAIL_TAKEN también marca el campo email', () => {
    expect(mapAuthError(fb('auth/email-already-in-use')).fields).toEqual({
      email: ['Ya existe una cuenta con ese email.'],
    });
  });

  it('un AppError pasa sin cambios y lo desconocido nunca llega crudo', () => {
    const app = new AppError('LAST_ENTRY');
    expect(mapAuthError(app)).toBe(app);
    for (const value of [new Error('boom'), 'texto', null, { code: 42 }]) {
      const mapped = mapAuthError(value);
      expect(mapped).toBeInstanceOf(AppError);
      expect(mapped.code).toBe('ERROR');
    }
  });
});
