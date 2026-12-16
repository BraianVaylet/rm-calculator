import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { fakeRepositories } from '../test/fakes';
import { useStats } from './useStats';

// Spec 011 tech §2: lista + un watchDetail por ejercicio con marca, sobre el backend
// en memoria (emite de nuevo con cada escritura, como Firestore).

async function setup(override?: (real: ExercisesRepository) => Partial<ExercisesRepository>) {
  const { repositories, backend } = fakeRepositories();
  const repo = backend.exercisesFor('ana');
  backend.putCatalogItem({
    id: 'snatch',
    name: 'Snatch',
    gimnastico: false,
    observacion: null,
    deleted: false,
  });
  const ids: string[] = [];
  for (const [name, rmKg] of [
    ['Back squat', 100],
    ['Clean', 80],
  ] as const) {
    const created = await repo.create({
      name,
      gimnastico: false,
      observacion: null,
      dolor: false,
      entry: { rmKg, reps: null, date: '2026-01-01', comment: null },
    });
    ids.push(created.value);
  }
  const exercises = (uid: string): ExercisesRepository => {
    const real = repositories.exercises(uid);
    return { ...real, ...override?.(real) };
  };
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoriesProvider value={{ ...repositories, exercises }}>{children}</RepositoriesProvider>
  );
  const view = renderHook(() => useStats('ana'), { wrapper });
  return { ...view, repo, ids };
}

describe('useStats (spec 011 tech §2)', () => {
  it('trae el detalle solo de los ejercicios con marca y deja de cargar al tenerlos', async () => {
    const { result, ids } = await setup();
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(Object.keys(result.current.details).sort()).toEqual([...ids].sort());
    expect(result.current.items?.map((item) => item.name)).toContain('Snatch');
    expect(result.current.details.snatch).toBeUndefined();
  });

  it('una marca nueva con la pantalla abierta llega sin volver a montar', async () => {
    const { result, repo, ids } = await setup();
    const id = ids[0] as string;
    await waitFor(() => expect(result.current.details[id]?.entries).toHaveLength(1));
    await act(async () => {
      await repo.addEntry(id, { rmKg: 110, reps: null, date: '2026-10-01', comment: null });
    });
    await waitFor(() => expect(result.current.details[id]?.entries).toHaveLength(2));
  });

  it('un ejercicio del catálogo que recibe su primera marca se suma', async () => {
    const { result, repo } = await setup();
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => {
      await repo.addEntry('snatch', { rmKg: 70, reps: null, date: '2026-10-01', comment: null });
    });
    await waitFor(() => expect(result.current.details.snatch?.entries).toHaveLength(1));
  });

  it('STA-A9: un error de un detalle llega como AppError', async () => {
    const { result } = await setup(() => ({
      watchDetail: (_id, _onData, onError) => {
        onError(new AppError('NETWORK'));
        return () => {};
      },
    }));
    await waitFor(() => expect(result.current.error?.code).toBe('NETWORK'));
  });

  it('al desmontar cierra todas las suscripciones de detalle', async () => {
    const open = new Set<string>();
    const { result, unmount } = await setup((real) => ({
      watchDetail: (id, onData, onError) => {
        open.add(id);
        const off = real.watchDetail(id, onData, onError);
        return () => {
          open.delete(id);
          off();
        };
      },
    }));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(open.size).toBe(2);
    unmount();
    expect(open.size).toBe(0);
  });
});
