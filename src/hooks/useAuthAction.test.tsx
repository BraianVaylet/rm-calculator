import { act, renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { useAuthAction } from './useAuthAction';

// 001 tech §6: un envío a la vez, errores de campo vs banner.

function deferred() {
  let resolve!: () => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('useAuthAction', () => {
  it('dos run en el mismo tick ejecutan la acción una sola vez', async () => {
    const { result } = renderHook(() => useAuthAction());
    const pending = deferred();
    const action = vi.fn(() => pending.promise);
    await act(async () => {
      void result.current.run('email', action);
      void result.current.run('email', action);
      void result.current.run('google', action);
    });
    expect(action).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe('email');
    await act(async () => pending.resolve());
    expect(result.current.busy).toBeNull();
  });

  it('VALIDATION va a los campos con el primer mensaje y sin banner', async () => {
    const { result } = renderHook(() => useAuthAction());
    await act(() =>
      result.current.run('email', async () => {
        throw new AppError('VALIDATION', {
          email: ['Email inválido', 'otro'],
          password: ['Corta'],
        });
      }),
    );
    expect(result.current.fields).toEqual({ email: 'Email inválido', password: 'Corta' });
    expect(result.current.error).toBeNull();
  });

  it('CANCELLED no muestra nada', async () => {
    const { result } = renderHook(() => useAuthAction());
    await act(() =>
      result.current.run('google', async () => {
        throw new AppError('CANCELLED');
      }),
    );
    expect(result.current.error).toBeNull();
    expect(result.current.fields).toEqual({});
  });

  it('otro error va al banner, también EMAIL_TAKEN; lo desconocido es ERROR', async () => {
    const { result } = renderHook(() => useAuthAction());
    await act(() =>
      result.current.run('email', async () => {
        throw new AppError('EMAIL_TAKEN');
      }),
    );
    expect(result.current.error?.code).toBe('EMAIL_TAKEN');
    expect(result.current.fields).toEqual({});
    await act(() =>
      result.current.run('email', async () => {
        throw new TypeError('boom');
      }),
    );
    expect(result.current.error?.code).toBe('ERROR');
  });

  it('busy vuelve a null al fallar y un nuevo envío limpia el error y los campos', async () => {
    const { result } = renderHook(() => useAuthAction());
    const failing = deferred();
    let run!: Promise<void>;
    act(() => {
      run = result.current.run('google', () => failing.promise);
    });
    expect(result.current.busy).toBe('google');
    await act(async () => {
      failing.reject(new AppError('NETWORK'));
      await run;
    });
    expect(result.current.busy).toBeNull();
    expect(result.current.error?.code).toBe('NETWORK');
    await act(() => result.current.run('email', async () => {}));
    expect(result.current.error).toBeNull();
  });

  it('clearError borra el banner', async () => {
    const { result } = renderHook(() => useAuthAction());
    await act(() =>
      result.current.run('email', async () => {
        throw new AppError('RATE_LIMITED');
      }),
    );
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });
});
