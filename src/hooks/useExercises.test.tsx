import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type { ErrorCallback, ExercisesRepository, SnapshotMeta } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';
import { fakeRepositories } from '../test/fakes';
import { useExercises } from './useExercises';

type Subscription = {
  uid: string;
  onData: (items: ExerciseListItem[], meta: SnapshotMeta) => void;
  onError: ErrorCallback;
  unsubscribed: boolean;
};

function item(name: string): ExerciseListItem {
  return {
    id: name,
    name,
    gimnastico: false,
    observacion: null,
    dolor: false,
    currentRm: { rmKg: 60, date: '2026-12-01' },
    currentReps: null,
    source: 'own',
    orphaned: false,
    addedAt: null,
  };
}

// watchList controlado a mano: el test decide cuándo llega cada snapshot o error.
function setup(initialUid = 'ana') {
  const { repositories, backend } = fakeRepositories();
  const subscriptions: Subscription[] = [];
  const exercises = (uid: string): ExercisesRepository => ({
    ...backend.exercisesFor(uid),
    watchList: (onData, onError) => {
      const subscription = { uid, onData, onError, unsubscribed: false };
      subscriptions.push(subscription);
      return () => {
        subscription.unsubscribed = true;
      };
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoriesProvider value={{ ...repositories, exercises }}>{children}</RepositoriesProvider>
  );
  const view = renderHook(({ uid }) => useExercises(uid), {
    wrapper,
    initialProps: { uid: initialUid },
  });
  const last = () => subscriptions.at(-1) as Subscription;
  return { ...view, subscriptions, last };
}

describe('useExercises', () => {
  it('arranca en undefined y después muestra el snapshot', () => {
    const { result, last } = setup();
    expect(result.current.items).toBeUndefined();
    act(() => last().onData([item('Back SQ')], { pending: false }));
    expect(result.current.items?.map((i) => i.name)).toEqual(['Back SQ']);
    expect(result.current.error).toBeNull();
  });

  it('un error de carga se informa y no borra la lista que ya estaba', () => {
    const { result, last } = setup();
    act(() => last().onData([item('Back SQ')], { pending: false }));
    act(() => last().onError(new AppError('NETWORK')));
    expect(result.current.error?.code).toBe('NETWORK');
    expect(result.current.items?.map((i) => i.name)).toEqual(['Back SQ']);
  });

  it('un error antes del primer snapshot deja items en undefined', () => {
    const { result, last } = setup();
    act(() => last().onError(new AppError('ERROR')));
    expect(result.current.error?.code).toBe('ERROR');
    expect(result.current.items).toBeUndefined();
  });

  it('al desmontar se desuscribe', () => {
    const { unmount, last } = setup();
    unmount();
    expect(last().unsubscribed).toBe(true);
  });

  it('con otro uid vuelve a cargar y nunca muestra la lista de la cuenta anterior', () => {
    const { result, rerender, subscriptions, last } = setup('ana');
    act(() => last().onData([item('Back SQ')], { pending: false }));
    act(() => last().onError(new AppError('NETWORK')));

    rerender({ uid: 'beto' });
    expect(result.current.items).toBeUndefined();
    expect(result.current.error).toBeNull();
    expect(subscriptions[0]?.unsubscribed).toBe(true);
    expect(last().uid).toBe('beto');

    act(() => last().onData([item('Snatch')], { pending: false }));
    expect(result.current.items?.map((i) => i.name)).toEqual(['Snatch']);
    expect(result.current.error).toBeNull();
  });
});
