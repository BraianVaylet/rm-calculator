import { act, renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import type {
  ErrorCallback,
  ExerciseDetail,
  ExercisesRepository,
  SnapshotMeta,
} from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { fakeRepositories } from '../test/fakes';
import { useExercise } from './useExercise';

type Subscription = {
  uid: string;
  id: string;
  onData: (detail: ExerciseDetail | null, meta: SnapshotMeta) => void;
  onError: ErrorCallback;
  unsubscribed: boolean;
};

function detail(id: string, name = id): ExerciseDetail {
  return {
    id,
    name,
    gimnastico: false,
    createdAt: 1,
    observacion: null,
    dolor: false,
    entries: [],
    source: 'own',
    orphaned: false,
  };
}

// watchDetail controlado a mano: el test decide cuándo llega cada snapshot o error.
function setup(initial = { uid: 'ana', id: 'e1' }) {
  const { repositories, backend } = fakeRepositories();
  const subscriptions: Subscription[] = [];
  const exercises = (uid: string): ExercisesRepository => ({
    ...backend.exercisesFor(uid),
    watchDetail: (id, onData, onError) => {
      const subscription = { uid, id, onData, onError, unsubscribed: false };
      subscriptions.push(subscription);
      return () => {
        subscription.unsubscribed = true;
      };
    },
  });
  const wrapper = ({ children }: { children: ReactNode }) => (
    <RepositoriesProvider value={{ ...repositories, exercises }}>{children}</RepositoriesProvider>
  );
  const view = renderHook(({ uid, id }) => useExercise(uid, id), {
    wrapper,
    initialProps: initial,
  });
  const last = () => subscriptions.at(-1) as Subscription;
  return { ...view, subscriptions, last };
}

describe('useExercise', () => {
  it('arranca en undefined y después muestra el detalle', () => {
    const { result, last } = setup();
    expect(result.current.detail).toBeUndefined();
    act(() => last().onData(detail('e1', 'Clean'), { pending: false }));
    expect(result.current.detail?.name).toBe('Clean');
    expect(result.current.error).toBeNull();
  });

  it('null = el ejercicio no existe (EJE-A20)', () => {
    const { result, last } = setup();
    act(() => last().onData(null, { pending: false }));
    expect(result.current.detail).toBeNull();
  });

  it('un error se informa y no borra el detalle que ya estaba', () => {
    const { result, last } = setup();
    act(() => last().onData(detail('e1'), { pending: false }));
    act(() => last().onError(new AppError('NETWORK')));
    expect(result.current.error?.code).toBe('NETWORK');
    expect(result.current.detail?.id).toBe('e1');
  });

  it('al desmontar se desuscribe', () => {
    const { unmount, last } = setup();
    unmount();
    expect(last().unsubscribed).toBe(true);
  });

  it('con otro id vuelve a cargar y nunca muestra el ejercicio anterior', () => {
    const { result, rerender, subscriptions, last } = setup();
    act(() => last().onData(detail('e1'), { pending: false }));
    act(() => last().onError(new AppError('NETWORK')));

    rerender({ uid: 'ana', id: 'e2' });
    expect(result.current.detail).toBeUndefined();
    expect(result.current.error).toBeNull();
    expect(subscriptions[0]?.unsubscribed).toBe(true);
    expect(last().id).toBe('e2');

    act(() => last().onData(detail('e2'), { pending: false }));
    expect(result.current.detail?.id).toBe('e2');
    expect(result.current.error).toBeNull();
  });

  it('con otro uid también reinicia', () => {
    const { result, rerender, last } = setup();
    act(() => last().onData(detail('e1'), { pending: false }));
    rerender({ uid: 'beto', id: 'e1' });
    expect(result.current.detail).toBeUndefined();
    expect(last().uid).toBe('beto');
  });
});
