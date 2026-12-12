import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { createPendingTracker } from './pendingTracker';

// 006 tech §3 y §6: cuenta las escrituras sin confirmar de toda la app.
function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((r) => setTimeout(r, 0));

describe('createPendingTracker', () => {
  it('empieza en 0', () => {
    expect(createPendingTracker().count()).toBe(0);
  });

  it('1 pendiente → 1 y el suscriptor se entera; al resolver → 0', async () => {
    const tracker = createPendingTracker();
    const seen: number[] = [];
    tracker.subscribe((n) => seen.push(n));
    const write = deferred();
    tracker.track(write.promise);
    expect(tracker.count()).toBe(1);
    write.resolve();
    await flush();
    expect(tracker.count()).toBe(0);
    expect(seen).toEqual([1, 0]);
  });

  it('dos pendientes → 2', () => {
    const tracker = createPendingTracker();
    tracker.track(deferred().promise);
    tracker.track(deferred().promise);
    expect(tracker.count()).toBe(2);
  });

  it('un rechazo vuelve a 0 y avisa con el AppError recibido (OFF-A5)', async () => {
    const tracker = createPendingTracker();
    const onError = vi.fn();
    tracker.onError(onError);
    const write = deferred();
    tracker.track(write.promise);
    write.reject(new AppError('SYNC_FAILED'));
    await flush();
    expect(tracker.count()).toBe(0);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ code: 'SYNC_FAILED' }));
  });

  it('un rechazo con algo que no es AppError avisa SYNC_FAILED', async () => {
    const tracker = createPendingTracker();
    const onError = vi.fn();
    tracker.onError(onError);
    tracker.track(Promise.reject(new Error('crudo')));
    await flush();
    const [error] = onError.mock.calls[0] ?? [];
    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({ code: 'SYNC_FAILED' });
  });

  it('desuscribirse corta los avisos', async () => {
    const tracker = createPendingTracker();
    const onCount = vi.fn();
    const onError = vi.fn();
    tracker.subscribe(onCount)();
    tracker.onError(onError)();
    tracker.track(Promise.reject(new AppError('SYNC_FAILED')));
    await flush();
    expect(onCount).not.toHaveBeenCalled();
    expect(onError).not.toHaveBeenCalled();
  });
});
