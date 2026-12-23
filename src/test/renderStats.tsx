import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { SessionProvider } from '../app/session';
import type { AthletesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { StatsPage } from '../pages/Stats';
import { FakeAuthService, fakeRepositories, makeUser } from './fakes';
import type { MemoryBackend } from './memoryRepositories';

// «Estadísticas» con los datos en memoria, para StatsAthletes y StatsExercises.

type Marks = [date: string, value: number][];
/** Con `catalogId`, marcas en ese ítem del catálogo; si no, un ejercicio propio. */
type Seed = { marks: Marks; gimnastico?: boolean } & ({ name: string } | { catalogId: string });

export async function seedAthlete(
  backend: MemoryBackend,
  uid: string,
  alias: string,
  exercises: Seed[],
) {
  await backend.account.ensureSeeded(uid, alias, '2026-12-01');
  const repo = backend.exercisesFor(uid);
  for (const { gimnastico = false, marks, ...target } of exercises) {
    const mark = ([date, value]: [string, number]) => ({
      rmKg: gimnastico ? null : value,
      reps: gimnastico ? value : null,
      date,
      comment: null,
    });
    if ('catalogId' in target) {
      for (const next of marks) await repo.addEntry(target.catalogId, mark(next));
      continue;
    }
    const [first, ...rest] = marks as [[string, number], ...[string, number][]];
    const { value: id } = await repo.create({
      name: target.name,
      gimnastico,
      observacion: null,
      dolor: false,
      entry: mark(first),
    });
    for (const next of rest) await repo.addEntry(id, mark(next));
  }
}

/** `/estadisticas` con la sesión de «profe», admin salvo que se diga otra cosa. */
export async function renderStats({
  admin = true,
  athletes,
  seed = true,
  wrapAthletes,
  initialEntries = ['/estadisticas'],
  prepare,
}: {
  admin?: boolean;
  /** Dirección de entrada (ATL-A5). */
  initialEntries?: string[];
  athletes?: AthletesRepository;
  seed?: boolean;
  /** Más datos antes de abrir la pantalla. */
  prepare?: (backend: MemoryBackend) => Promise<unknown>;
  /** Envuelve el repositorio en memoria (espías). */
  wrapAthletes?: (athletes: AthletesRepository) => AthletesRepository;
} = {}) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'profe', displayName: 'Profe' })),
  );
  await backend.account.ensureSeeded('profe', 'Profe', '2026-12-01');
  if (admin) backend.setAdmin('profe');
  if (seed) {
    await seedAthlete(backend, 'ana', 'Ana', [
      {
        name: 'Zercher',
        marks: [
          ['2026-01-10', 80],
          ['2026-11-01', 90],
        ],
      },
      { name: 'Muscle-up', gimnastico: true, marks: [['2026-11-20', 5]] },
    ]);
    await seedAthlete(backend, 'beto', 'Beto', [{ name: 'Clean', marks: [['2026-12-01', 70]] }]);
    // Sin marcas: no es un atleta activo.
    await backend.account.ensureSeeded('carla', 'Carla', '2026-12-01');
    // El profe con marcas propias: no aparece en «Atletas».
    await seedAthlete(backend, 'profe', 'Profe', [
      {
        name: 'Snatch',
        marks: [
          ['2026-11-01', 50],
          ['2026-12-01', 60],
        ],
      },
    ]);
  }
  await prepare?.(backend);
  const wrapped = wrapAthletes?.(repositories.athletes);
  render(
    <RepositoriesProvider
      value={{ ...repositories, athletes: athletes ?? wrapped ?? repositories.athletes }}
    >
      <SessionProvider>
        <MemoryRouter initialEntries={initialEntries}>
          <Routes>
            <Route path="/estadisticas" element={<StatsPage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('link', { name: /^Volver a / });
  return { user: userEvent.setup() };
}

export const viewSelector = () => screen.queryByRole('radiogroup', { name: 'Estadísticas de' });

export async function openAthletes(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('radio', { name: 'Atletas' }));
}
