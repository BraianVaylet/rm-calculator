import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import type { AthletesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';
import { StatsPage } from './Stats';

// Spec 012 (MEJ-A9, A10, A12): «Mías» / «Atletas» en Estadísticas para el profe,
// con los datos en memoria; «hoy» fijo en 16/12/2026.

type Marks = [date: string, value: number][];

async function seedAthlete(
  backend: MemoryBackend,
  uid: string,
  alias: string,
  exercises: { name: string; gimnastico?: boolean; marks: Marks }[],
) {
  await backend.account.ensureSeeded(uid, alias, '2026-12-01');
  const repo = backend.exercisesFor(uid);
  for (const { name, gimnastico = false, marks } of exercises) {
    const mark = ([date, value]: [string, number]) => ({
      rmKg: gimnastico ? null : value,
      reps: gimnastico ? value : null,
      date,
      comment: null,
    });
    const [first, ...rest] = marks as [[string, number], ...[string, number][]];
    const { value: id } = await repo.create({
      name,
      gimnastico,
      observacion: null,
      dolor: false,
      entry: mark(first),
    });
    for (const next of rest) await repo.addEntry(id, mark(next));
  }
}

async function renderStats({
  admin = true,
  athletes,
  seed = true,
}: {
  admin?: boolean;
  athletes?: AthletesRepository;
  seed?: boolean;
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
    await seedAthlete(backend, 'profe', 'Profe', [{ name: 'Snatch', marks: [['2026-12-01', 60]] }]);
  }
  render(
    <RepositoriesProvider value={{ ...repositories, athletes: athletes ?? repositories.athletes }}>
      <SessionProvider>
        <MemoryRouter initialEntries={['/estadisticas']}>
          <Routes>
            <Route path="/estadisticas" element={<StatsPage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Estadísticas' });
  return { user: userEvent.setup() };
}

const viewSelector = () => screen.queryByRole('radiogroup', { name: 'Estadísticas de' });

async function openAthletes(user: ReturnType<typeof userEvent.setup>) {
  await user.click(await screen.findByRole('radio', { name: 'Atletas' }));
}

const card = (name: string) =>
  screen.getByRole('heading', { level: 3, name }).closest('article') as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 16, 10));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Estadísticas del profe (MEJ-A9)', () => {
  it('MEJ-A9: un atleta no ve el selector «Mías» / «Atletas»', async () => {
    await renderStats({ admin: false });
    await screen.findByRole('region', { name: 'Evolución' });
    expect(viewSelector()).toBeNull();
  });

  it('MEJ-A9: el profe ve el selector con «Mías» elegido y sus propias estadísticas', async () => {
    await renderStats();
    const selector = await screen.findByRole('radiogroup', { name: 'Estadísticas de' });
    expect(within(selector).getByRole('radio', { name: 'Mías' })).toBeChecked();
    expect(within(selector).getByRole('radio', { name: 'Atletas' })).not.toBeChecked();
    const rm = await screen.findByRole('region', { name: 'RM por ejercicio' });
    expect(await within(rm).findByText('Snatch')).toBeVisible();
  });
});

describe('Estadísticas de atletas (MEJ-A10)', () => {
  it('MEJ-A10: lista solo atletas activos, sin el profe, y arranca con el primero', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    const select = await screen.findByRole('combobox', { name: 'Atleta' });
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Ana', 'Beto']);
    expect(select).toHaveValue('ana');
    expect(screen.queryByRole('region', { name: 'RM por ejercicio' })).toBeNull();
  });

  it('MEJ-A10: por ejercicio, RM vigente, % de evolución y gráfico; ordenados por nombre', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await screen.findByRole('combobox', { name: 'Atleta' });
    const names = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['Muscle-up', 'Zercher']);

    const zercher = card('Zercher');
    expect(within(zercher).getByText('RM del 01/11/2026')).toBeVisible();
    expect(within(zercher).getByText('90')).toBeVisible();
    expect(within(zercher).getByText('+12,5 %')).toBeVisible();
    expect(
      within(zercher).getByRole('slider', { name: 'Seleccionar punto del gráfico' }),
    ).toBeVisible();

    const muscleUp = card('Muscle-up');
    expect(within(muscleUp).getByText('Marca del 20/11/2026')).toBeVisible();
    expect(within(muscleUp).getByText('Una sola marca')).toBeVisible();
    // Con una sola marca no hay gráfico (GRA-A1).
    expect(within(muscleUp).queryByRole('slider')).toBeNull();
  });

  it('MEJ-A10: elegir otro atleta muestra sus ejercicios', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await user.selectOptions(await screen.findByRole('combobox', { name: 'Atleta' }), 'beto');
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Clean',
    ]);
  });

  it('MEJ-A10: el período recalcula el % con las reglas de STA', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await screen.findByRole('combobox', { name: 'Atleta' });
    await user.click(screen.getByRole('radio', { name: '3 meses' }));
    // Base = vigente al inicio del período (80, de enero) → 90: sigue +12,5 %.
    expect(within(card('Zercher')).getByText('+12,5 %')).toBeVisible();
  });
});

describe('Estadísticas de atletas: estados (MEJ-A12)', () => {
  it('MEJ-A12: sin atletas activos muestra el texto vacío', async () => {
    const { user } = await renderStats({ seed: false });
    await openAthletes(user);
    expect(await screen.findByText('Todavía ningún atleta registró marcas.')).toBeVisible();
  });

  it('MEJ-A12: esqueletos mientras carga', async () => {
    const { user } = await renderStats({ athletes: { load: () => new Promise(() => {}) } });
    await openAthletes(user);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('MEJ-A12: un error de carga se muestra con el mensaje del catálogo', async () => {
    const { user } = await renderStats({
      athletes: { load: async () => Promise.reject(new AppError('NETWORK')) },
    });
    await openAthletes(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
  });
});
