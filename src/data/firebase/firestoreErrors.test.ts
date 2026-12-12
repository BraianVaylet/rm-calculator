import { describe, expect, it } from 'vitest';
import { AppError } from '../../domain/errors';
import { mapFirestoreError } from './firestoreErrors';

const fbError = (code: string) => Object.assign(new Error(code), { code });

describe('mapFirestoreError (000 tech §5)', () => {
  it.each(['unavailable', 'deadline-exceeded'])('%s → NETWORK', (code) => {
    expect(mapFirestoreError(fbError(code))).toMatchObject({ code: 'NETWORK' });
  });

  it.each(['permission-denied', 'internal', 'aborted', 'resource-exhausted'])(
    '%s → ERROR genérico, sin el mensaje de Firebase',
    (code) => {
      const mapped = mapFirestoreError(fbError(code));
      expect(mapped).toBeInstanceOf(AppError);
      expect(mapped).toMatchObject({ code: 'ERROR' });
      expect(mapped.message).not.toContain(code);
    },
  );

  it('un AppError pasa sin cambios', () => {
    const error = new AppError('VALIDATION', { alias: ['x'] });
    expect(mapFirestoreError(error)).toBe(error);
  });

  it('cualquier otro valor → ERROR', () => {
    expect(mapFirestoreError('raro')).toMatchObject({ code: 'ERROR' });
  });
});
