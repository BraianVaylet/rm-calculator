import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SessionProvider } from '../app/session';
import type { ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import type { ExerciseListItem } from '../domain/models';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { Home } from './Home';

type ListOverride = ExercisesRepository['watchList'];

// Home con sesión iniciada sobre el backend en memoria. Con `profile` la cuenta
// ya existe (sin perfil, la sesión la siembra con los 11 de EJE-A1) y arranca con
// `names` como únicos ejercicios. `watchList` se puede reemplazar para congelar
// la carga o simular un error.
async function renderHome({
  displayName = 'Ana Pérez',
  profile = true,
  names = [],
  watchList,
}: {
  displayName?: string;
  profile?: boolean;
  names?: (string | [string, number])[];
  watchList?: ListOverride;
} = {}) {
  const user = makeUser({ uid: 'ana', displayName });
  const { repositories, backend } = fakeRepositories(new FakeAuthService(user));
  const repo = backend.exercisesFor('ana');
  if (profile) {
    await backend.account.ensureSeeded('ana', 'Anita', '2026-12-01');
    const seeded = await new Promise<ExerciseListItem[]>((resolve) => {
      const stop = repo.watchList(
        (items) => {
          stop();
          resolve(items);
        },
        () => {},
      );
    });
    for (const { id } of seeded) await repo.remove(id);
  }
  const ids: string[] = [];
  for (const entry of names) {
    const [name, rmKg] = typeof entry === 'string' ? [entry, 60] : entry;
    ids.push((await create(repo, name, rmKg)).value);
  }
  const exercises = (uid: string): ExercisesRepository => {
    const real = repositories.exercises(uid);
    return watchList ? { ...real, watchList } : real;
  };
  const view = render(
    <RepositoriesProvider value={{ ...repositories, exercises }}>
      <SessionProvider>
        <MemoryRouter>
          <Home />
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { ...view, backend, ids };
}

function create(repo: ExercisesRepository, name: string, rmKg: number) {
  return repo.create({
    name,
    gimnastico: false,
    observacion: null,
    dolor: false,
    entry: { rmKg, reps: null, date: '2026-12-01', comment: null },
  });
}

const never: ListOverride = () => () => {};

describe('Home (EJE-A3..A8)', () => {
  it('EJE-A3: saluda con el alias del perfil sobre el título', async () => {
    await renderHome();
    expect(await screen.findByText('Hola, Anita')).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  });

  it('EJE-A3: sin perfil todavía, saluda con el alias provisorio', async () => {
    await renderHome({ profile: false, displayName: 'Ana Pérez', watchList: never });
    expect(await screen.findByText('Hola, Ana Pérez')).toBeVisible();
  });

  it('EJE-A6: mientras carga muestra 3 skeletons y nada más', async () => {
    const { container } = await renderHome({ watchList: never });
    await screen.findByRole('heading', { level: 1, name: 'Tus ejercicios' });
    expect(container.querySelectorAll('.bv-skeleton')).toHaveLength(3);
    expect(screen.queryByRole('link', { name: 'Nuevo ejercicio' })).toBeNull();
  });

  it('EJE-A6: un error de carga muestra el banner y no deja skeletons', async () => {
    const failing: ListOverride = (_onData, onError) => {
      queueMicrotask(() => onError(new AppError('NETWORK')));
      return () => {};
    };
    const { container } = await renderHome({ watchList: failing });
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Necesitás conexión para esto. Revisá tu señal y probá de nuevo.',
    );
    expect(container.querySelectorAll('.bv-skeleton')).toHaveLength(0);
  });

  it('EJE-A6: un error después de tener datos deja la lista con el banner arriba', async () => {
    const failing: ListOverride = (onData, onError) => {
      queueMicrotask(() => {
        onData(
          [
            {
              id: 'e1',
              name: 'Back SQ',
              gimnastico: false,
              observacion: null,
              dolor: false,
              currentRm: { rmKg: 60, date: '2026-12-01' },
              currentReps: null,
            },
          ],
          { pending: false },
        );
        onError(new AppError('ERROR'));
      });
      return () => {};
    };
    await renderHome({ watchList: failing });
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un error inesperado.');
    expect(screen.getByRole('link', { name: /Back SQ/ })).toBeVisible();
  });

  it('EJE-A7: sin ejercicios muestra el estado vacío con una sola salida', async () => {
    await renderHome();
    expect(
      await screen.findByRole('heading', { name: 'Todavía no cargaste ejercicios' }),
    ).toBeVisible();
    expect(screen.getByText('Registrá tu primer RM para empezar a calcular cargas.')).toBeVisible();
    const links = screen.getAllByRole('link', { name: 'Nuevo ejercicio' });
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/exercises/new');
  });

  it('EJE-A4: lista en orden alfabético sin distinguir mayúsculas', async () => {
    await renderHome({ names: ['snatch', 'Back SQ', 'clean'] });
    const list = await screen.findByRole('list');
    await within(list).findByText('snatch');
    const names = within(list)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.bv-row__name')?.textContent);
    expect(names).toEqual(['Back SQ', 'clean', 'snatch']);
  });

  // REG-A8
  it('EJE-A5: cada fila lleva al detalle y muestra la marca vigente', async () => {
    const { ids } = await renderHome({ names: [['Back SQ', 72.5]] });
    const row = await screen.findByRole('link', { name: /Back SQ/ });
    expect(row).toHaveAttribute('href', `/exercises/${ids[0]}`);
    expect(row).toHaveTextContent('72,5 kg');
  });

  it('EJE-A8: con ejercicios, CTA flotante «Nuevo ejercicio» y sin estado vacío', async () => {
    await renderHome({ names: ['Back SQ'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    const ctas = screen.getAllByRole('link', { name: 'Nuevo ejercicio' });
    expect(ctas).toHaveLength(1);
    expect(ctas[0]).toHaveAttribute('href', '/exercises/new');
    expect(ctas[0]?.closest('.bv-cta-bar')).not.toBeNull();
    expect(screen.queryByText('Todavía no cargaste ejercicios')).toBeNull();
  });
});
