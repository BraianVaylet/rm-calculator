import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import { createPendingTracker } from '../data/pendingTracker';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { fakeRepositories } from '../test/fakes';
import { usePendingWrites } from './usePendingWrites';

// Estado del rastreador para la UI: aviso OFF-A4 y banner OFF-A5 (006 tech §3).
function setup() {
  const tracker = createPendingTracker();
  const { repositories } = fakeRepositories();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoriesProvider value={{ ...repositories, pending: tracker }}>
      {children}
    </RepositoriesProvider>
  );
  return { tracker, ...renderHook(() => usePendingWrites(), { wrapper }) };
}

function deferred() {
  let resolve!: () => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<void>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('usePendingWrites', () => {
  it('sigue la cuenta de pendientes', async () => {
    const { tracker, result } = setup();
    expect(result.current.count).toBe(0);
    const write = deferred();
    act(() => tracker.track(write.promise));
    expect(result.current.count).toBe(1);
    await act(async () => write.resolve());
    expect(result.current.count).toBe(0);
  });

  it('un rechazo deja el error para el banner y "Entendido" lo cierra (OFF-A5)', async () => {
    const { tracker, result } = setup();
    expect(result.current.error).toBeNull();
    const write = deferred();
    act(() => tracker.track(write.promise));
    await act(async () => write.reject(new AppError('SYNC_FAILED')));
    expect(result.current.error).toMatchObject({ code: 'SYNC_FAILED' });
    expect(result.current.count).toBe(0);
    act(() => result.current.dismissError());
    expect(result.current.error).toBeNull();
  });
});
