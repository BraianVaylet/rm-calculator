import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import type { ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { StatsPage } from './Stats';

// Spec 011 (STA-A1..A9) con los datos en memoria; «hoy» fijo en 16/12/2026.

type Seed = {
  name: string;
  gimnastico?: boolean;
  /** Pasa a gimnástico después de cargar marcas en kg (EJE-A16: los registros no cambian). */
  toGimnastico?: boolean;
  marks: [date: string, value: number][];
};

async function renderStats(
  seeds: Seed[] = [],
  override?: (real: ExercisesRepository) => Partial<ExercisesRepository>,
) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'ana', displayName: 'Ana' })),
  );
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  const repo = backend.exercisesFor('ana');
  const ids: Record<string, string> = {};
  for (const { name, gimnastico = false, toGimnastico = false, marks } of seeds) {
    const mark = ([date, value]: [string, number]) => ({
      rmKg: gimnastico ? null : value,
      reps: gimnastico ? value : null,
      date,
      comment: null,
    });
    const [first, ...rest] = marks as [[string, number], ...[string, number][]];
    const id = (
      await repo.create({ name, gimnastico, observacion: null, dolor: false, entry: mark(first) })
    ).value;
    for (const next of rest) await repo.addEntry(id, mark(next));
    if (toGimnastico)
      await repo.updateMeta(id, { gimnastico: true, observacion: null, dolor: false });
    ids[name] = id;
  }
  const exercises = (uid: string): ExercisesRepository => {
    const real = repositories.exercises(uid);
    return { ...real, ...override?.(real) };
  };
  render(
    <RepositoriesProvider value={{ ...repositories, exercises }}>
      <SessionProvider>
        <MemoryRouter initialEntries={['/estadisticas']}>
          <Routes>
            <Route path="/estadisticas" element={<StatsPage />} />
            <Route path="/" element={<h1>Tus ejercicios</h1>} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Estadísticas' });
  return { user: userEvent.setup(), ids };
}

const evolutionSection = () => screen.getByRole('region', { name: 'Evolución' });
const rmSection = () => screen.getByRole('region', { name: 'RM por ejercicio' });
const evolutionRow = async (name: string) =>
  (await within(evolutionSection()).findByText(name)).closest('a') as HTMLAnchorElement;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 16, 10));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Estadísticas (STA-A1, A2)', () => {
  it('STA-A1: título y «Volver a Ejercicios» al inicio', async () => {
    const { user } = await renderStats();
    await user.click(screen.getByRole('link', { name: 'Volver a Ejercicios' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Tus ejercicios' })).toBeVisible();
  });

  it('STA-A2: período con cuatro opciones y «Todo» elegido; cambiarlo recalcula', async () => {
    const { user } = await renderStats([
      {
        name: 'Back squat',
        marks: [
          ['2026-01-01', 100],
          ['2026-08-01', 110],
        ],
      },
      {
        name: 'Clean',
        marks: [
          ['2026-01-01', 100],
          ['2026-11-01', 105],
        ],
      },
    ]);
    const period = screen.getByRole('radiogroup', { name: 'Período' });
    const options = within(period).getAllByRole('radio');
    expect(options.map((o) => (o as HTMLInputElement).labels?.[0]?.textContent)).toEqual([
      '3 meses',
      '6 meses',
      '1 año',
      'Todo',
    ]);
    expect(within(period).getByRole('radio', { name: 'Todo' })).toBeChecked();
    expect(await evolutionRow('Back squat')).toHaveTextContent('+10 %');
    await user.click(within(period).getByRole('radio', { name: '3 meses' }));
    expect(await evolutionRow('Back squat')).toHaveTextContent('Sin marcas en el período');
    expect(await evolutionRow('Clean')).toHaveTextContent('+5 %');
  });
});

describe('Evolución (STA-A4, A5, A7)', () => {
  it('STA-A4: fila con %, «base → vigente» y link al detalle', async () => {
    const { ids } = await renderStats([
      {
        name: 'Back squat',
        marks: [
          ['2026-01-01', 100],
          ['2026-10-01', 112.5],
        ],
      },
      {
        name: 'Pull-up',
        gimnastico: true,
        marks: [
          ['2026-01-01', 10],
          ['2026-10-01', 12],
        ],
      },
    ]);
    const squat = await evolutionRow('Back squat');
    expect(squat).toHaveTextContent('+12,5 %');
    expect(squat).toHaveTextContent('100 → 112,5 kg');
    expect(squat).toHaveAttribute('href', `/exercises/${ids['Back squat']}`);
    expect(await evolutionRow('Pull-up')).toHaveTextContent('10 → 12 reps');
  });

  it('STA-A5: una sola marca → «Una sola marca», fuera del promedio', async () => {
    await renderStats([
      { name: 'Snatch', marks: [['2026-10-01', 70]] },
      {
        name: 'Clean',
        marks: [
          ['2026-01-01', 80],
          ['2026-10-01', 100],
        ],
      },
    ]);
    const snatch = await evolutionRow('Snatch');
    expect(snatch).toHaveTextContent('Una sola marca');
    // Revisión final: el estado puede partirse en dos líneas y no aplasta el nombre a 320 px.
    expect(within(snatch).getByText('Una sola marca')).toHaveClass('bv-stats__status');
    expect(screen.getByText('en 1 ejercicio')).toBeVisible();
    expect(screen.getByText('+25 %', { selector: '.bv-stats__average' })).toBeVisible();
  });

  it('STA-A7: promedio simple de los % con «en 2 ejercicios»', async () => {
    await renderStats([
      {
        name: 'Back squat',
        marks: [
          ['2026-01-01', 100],
          ['2026-10-01', 120],
        ],
      },
      {
        name: 'Clean',
        marks: [
          ['2026-01-01', 100],
          ['2026-10-01', 110],
        ],
      },
    ]);
    await evolutionRow('Clean');
    expect(within(evolutionSection()).getByText('Promedio')).toBeVisible();
    expect(screen.getByText('+15 %', { selector: '.bv-stats__average' })).toBeVisible();
    expect(screen.getByText('en 2 ejercicios')).toBeVisible();
  });

  it('STA-A7: sin ningún % muestra el texto vacío en lugar del promedio y la lista', async () => {
    await renderStats([{ name: 'Snatch', marks: [['2026-10-01', 70]] }]);
    expect(
      await within(evolutionSection()).findByText(
        'Todavía no hay marcas para comparar en este período.',
      ),
    ).toBeVisible();
    expect(within(evolutionSection()).queryByText('Promedio')).toBeNull();
    expect(within(evolutionSection()).queryByText('Snatch')).toBeNull();
  });
});

describe('RM por ejercicio (STA-A8)', () => {
  it('STA-A8: los ejercicios con marca, por nombre, con la fila de la Home', async () => {
    await renderStats([
      { name: 'Snatch', marks: [['2026-10-01', 70]] },
      { name: 'Clean', marks: [['2026-09-01', 90]] },
    ]);
    const rows = await within(rmSection()).findAllByRole('link');
    expect(rows.map((row) => row.querySelector('.bv-row__name')?.textContent)).toEqual([
      'Clean',
      'Snatch',
    ]);
    expect(rows[0]).toHaveTextContent('RM del 01/09/2026');
    expect(rows[0]).toHaveTextContent('90 kg');
  });

  it('STA-A8: un gimnástico con marcas solo en kg no aparece (no tiene marca en su modo)', async () => {
    await renderStats([
      { name: 'Clean', marks: [['2026-09-01', 90]] },
      { name: 'Muscle-up', toGimnastico: true, marks: [['2026-09-01', 50]] },
    ]);
    const rows = await within(rmSection()).findAllByRole('link');
    expect(rows.map((row) => row.querySelector('.bv-row__name')?.textContent)).toEqual(['Clean']);
    expect(within(rmSection()).queryByText('Sin marca')).toBeNull();
  });

  it('STA-A8: sin marcas → «Todavía no registraste ningún RM.»', async () => {
    await renderStats();
    expect(await within(rmSection()).findByText('Todavía no registraste ningún RM.')).toBeVisible();
  });
});

describe('Carga y errores (STA-A9)', () => {
  it('STA-A9: esqueletos mientras la lista no llega', async () => {
    await renderStats([], () => ({ watchList: () => () => {} }));
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('STA-A9: un error de carga se muestra con el mensaje del catálogo', async () => {
    const error = new AppError('NETWORK');
    await renderStats([{ name: 'Snatch', marks: [['2026-10-01', 70]] }], () => ({
      watchDetail: (_id, _onData, onError) => {
        onError(error);
        return () => {};
      },
    }));
    expect(await screen.findByRole('alert')).toHaveTextContent(error.message);
  });
});
