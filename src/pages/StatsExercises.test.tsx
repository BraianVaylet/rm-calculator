import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AthletesRepository } from '../data/ports';
import { AppError } from '../domain/errors';
import type { MemoryBackend } from '../test/memoryRepositories';
import { openAthletes, renderStats, seedAthlete, viewSelector } from '../test/renderStats';

// Spec 017 (LEC-A2..A6): «Por ejercicio» dentro de «Atletas»; «hoy» fijo en 16/12/2026.

type User = Awaited<ReturnType<typeof renderStats>>['user'];

const LIST = '/estadisticas?vista=ejercicios';
const SQUAT = `${LIST}&ejercicio=back-squat`;

/** Dos ejercicios del catálogo con marcas, uno sin marcas y uno gimnástico. */
async function catalogMarks(backend: MemoryBackend) {
  const item = (id: string, name: string, gimnastico = false) =>
    backend.putCatalogItem({ id, name, gimnastico, observacion: null, deleted: false });
  item('back-squat', 'Back squat');
  item('pull-up', 'Pull-up', true);
  item('row', 'Remo');
  await seedAthlete(backend, 'ana', 'Ana', [
    { catalogId: 'back-squat', marks: [['2026-12-01', 97.5]] },
    { catalogId: 'pull-up', gimnastico: true, marks: [['2026-12-02', 12]] },
  ]);
  await seedAthlete(backend, 'beto', 'Beto', [
    { catalogId: 'back-squat', marks: [['2026-09-16', 120]] },
  ]);
  await seedAthlete(backend, 'dario', 'Darío', [
    { catalogId: 'back-squat', marks: [['2026-09-17', 97.5]] },
  ]);
  // El admin no aparece, aunque tenga marca.
  await seedAthlete(backend, 'profe', 'Profe', [
    { catalogId: 'back-squat', marks: [['2026-12-10', 200]] },
  ]);
}

const render = (options: Parameters<typeof renderStats>[0] = {}) =>
  renderStats({ prepare: catalogMarks, ...options });

const groupSelector = () => screen.queryByRole('radiogroup', { name: 'Ver' });
const group = (name: string) =>
  within(screen.getByRole('radiogroup', { name: 'Ver' })).getByRole('radio', { name });
const exercises = () => screen.findByRole('list', { name: 'Ejercicios' });
const row = (name: string) => screen.getByRole('link', { name: new RegExp(`^${name}`) });
const marks = async () =>
  within(await screen.findByRole('list', { name: 'Marcas' })).getAllByRole('listitem');

async function openByExercise(user: User) {
  await openAthletes(user);
  await user.click(await screen.findByRole('radio', { name: 'Por ejercicio' }));
}

function spyList(run: (list: AthletesRepository['list']) => AthletesRepository['list'] = (l) => l) {
  const list = vi.fn<AthletesRepository['list']>();
  const load = vi.fn<AthletesRepository['load']>();
  return {
    list,
    load,
    wrapAthletes: (athletes: AthletesRepository) => {
      list.mockImplementation(run(athletes.list));
      load.mockImplementation(athletes.load);
      return { list, load };
    },
  };
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 16, 10));
});

afterEach(() => {
  vi.useRealTimers();
});

describe('Selector «Ver» (LEC-A2)', () => {
  it('LEC-A2: en «Atletas», «Por atleta» es la opción por defecto; en «Mías» no está', async () => {
    const { user } = await render();
    await screen.findByRole('region', { name: 'Evolución' });
    expect(groupSelector()).toBeNull();
    await openAthletes(user);
    expect(group('Por atleta')).toBeChecked();
    expect(group('Por ejercicio')).not.toBeChecked();
    expect(await screen.findByRole('list', { name: 'Atletas' })).toBeVisible();
  });

  it('LEC-A2: ir a «Por ejercicio» y volver conserva la búsqueda de atletas', async () => {
    const { user } = await render();
    await openAthletes(user);
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar atleta' }), 'an');
    await user.click(group('Por ejercicio'));
    await exercises();
    expect(screen.queryByRole('searchbox')).toBeNull();
    await user.click(group('Por atleta'));
    expect(await screen.findByRole('searchbox', { name: 'Buscar atleta' })).toHaveValue('an');
  });
});

describe('Lista de ejercicios (LEC-A3)', () => {
  it('LEC-A3: los del catálogo con marca, por nombre y con cuántos atletas', async () => {
    const { user } = await render();
    await openByExercise(user);
    const rows = within(await exercises()).getAllByRole('link');
    expect(rows.map((r) => r.querySelector('.bv-row__name')?.textContent)).toEqual([
      'Back squat',
      'Pull-up',
    ]);
    expect(within(row('Back squat')).getByText('3 atletas')).toBeVisible();
    expect(within(row('Pull-up')).getByText('1 atleta')).toBeVisible();
  });

  it('LEC-A3: sin marcas en el catálogo lo dice, aunque haya atletas con ejercicios propios', async () => {
    await renderStats({ initialEntries: [LIST] });
    expect(
      await screen.findByText('Todavía no hay marcas en los ejercicios del catálogo.'),
    ).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Ejercicios' })).toBeNull();
  });
});

describe('Un ejercicio (LEC-A4)', () => {
  it('LEC-A4: quién tiene marca, de mayor a menor y por alias, con las viejas señaladas', async () => {
    const { user } = await render();
    await openByExercise(user);
    await exercises();
    await user.click(row('Back squat'));

    expect(screen.getByRole('heading', { level: 1, name: 'Back squat' })).toHaveFocus();
    const items = await marks();
    expect(items.map((li) => li.textContent)).toEqual([
      'BetoRM del 16/09/2026Hace más de 90 días120 kg',
      'AnaRM del 01/12/202697,5 kg',
      // 90 días justos: todavía no.
      'DaríoRM del 17/09/202697,5 kg',
    ]);
    // Las filas no abren al atleta: cada uno que se abre gasta lecturas.
    expect(
      within(await screen.findByRole('list', { name: 'Marcas' })).queryByRole('link'),
    ).toBeNull();
    // Es una pantalla más adentro: no están los selectores.
    expect(viewSelector()).toBeNull();
    expect(groupSelector()).toBeNull();
  });

  it('LEC-A4: un gimnástico va en repeticiones', async () => {
    await render({ initialEntries: [`${LIST}&ejercicio=pull-up`] });
    expect((await marks()).map((li) => li.textContent)).toEqual(['AnaMarca del 02/12/202612 reps']);
  });

  it('LEC-A4: «Volver a Atletas» vuelve a la lista de ejercicios con el foco en su fila', async () => {
    const { user } = await render();
    await openByExercise(user);
    await exercises();
    await user.click(row('Pull-up'));
    await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
    await exercises();
    expect(row('Pull-up')).toHaveFocus();
    expect(group('Por ejercicio')).toBeChecked();
  });
});

describe('Direcciones de «Por ejercicio» (LEC-A5)', () => {
  it('LEC-A5: la lista y cada ejercicio se abren por su dirección', async () => {
    const { user } = await render({ initialEntries: [SQUAT] });
    expect(await screen.findByRole('heading', { level: 1, name: 'Back squat' })).toHaveFocus();
    expect(await marks()).toHaveLength(3);
    await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
    expect(await exercises()).toBeVisible();
    expect(row('Back squat')).toHaveFocus();
  });

  it('LEC-A5: un ejercicio que no está en la lista no tiene marcas; al volver, el foco va al título', async () => {
    const { user } = await render({ initialEntries: [`${LIST}&ejercicio=row`] });
    expect(await screen.findByText('Este ejercicio no tiene marcas.')).toBeVisible();
    expect(screen.getByRole('heading', { level: 1, name: 'Ejercicio' })).toHaveFocus();
    await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
    await exercises();
    expect(screen.getByRole('heading', { level: 1, name: 'Estadísticas' })).toHaveFocus();
  });

  it('LEC-A5: un atleta que abre esas direcciones ve «Mías» y no se lee nada', async () => {
    const spy = spyList();
    await render({ admin: false, initialEntries: [SQUAT], wrapAthletes: spy.wrapAthletes });
    expect(await screen.findByRole('region', { name: 'Evolución' })).toBeVisible();
    expect(groupSelector()).toBeNull();
    expect(spy.list).not.toHaveBeenCalled();
  });
});

describe('La misma lectura del día (LEC-A6)', () => {
  const updated =
    'Los datos se actualizan una vez por día. Última actualización: 16/12/2026 a las 10:00.';

  it('LEC-A6: cambiar de vista y abrir ejercicios no lee nada más', async () => {
    const spy = spyList();
    const { user } = await render({ wrapAthletes: spy.wrapAthletes });
    await openAthletes(user);
    await screen.findByRole('list', { name: 'Atletas' });
    for (const name of ['Back squat', 'Pull-up']) {
      await user.click(group('Por ejercicio'));
      await exercises();
      expect(screen.getByText(updated)).toBeVisible();
      await user.click(row(name));
      await marks();
      expect(screen.getByText(updated)).toBeVisible();
      await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
      await exercises();
      await user.click(group('Por atleta'));
    }
    expect(spy.list).toHaveBeenCalledTimes(1);
    expect(spy.load).not.toHaveBeenCalled();
    expect(screen.queryByRole('button', { name: /actualizar/i })).toBeNull();
  });

  it.each([
    ['«Por atleta»', '/estadisticas?vista=atletas', 'Atletas'],
    ['«Por ejercicio»', LIST, 'Ejercicios'],
  ])('LEC-A6: si la lectura falla, «Reintentar» en %s vuelve a leer', async (_name, url, list) => {
    let fail = true;
    const spy = spyList((read) => async (uid) => {
      if (fail) throw new AppError('NETWORK');
      return read(uid);
    });
    const { user } = await render({ initialEntries: [url], wrapAthletes: spy.wrapAthletes });
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);

    // Sigue sin señal: el aviso y el botón quedan, con el foco donde estaba.
    const retry = screen.getByRole('button', { name: 'Reintentar' });
    await user.click(retry);
    await vi.waitFor(() => expect(spy.list).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(retry).not.toHaveAttribute('aria-disabled', 'true'));
    expect(retry).toHaveFocus();

    fail = false;
    await user.click(retry);
    expect(await screen.findByRole('list', { name: list })).toBeVisible();
    expect(screen.queryByRole('alert')).toBeNull();
    // El botón ya no está: el foco no queda en <body>.
    expect(screen.getByRole('heading', { level: 1, name: 'Estadísticas' })).toHaveFocus();
  });

  it('LEC-A6: esqueletos mientras carga, también en la dirección de un ejercicio', async () => {
    await render({
      initialEntries: [SQUAT],
      wrapAthletes: (athletes) => ({ ...athletes, list: () => new Promise(() => {}) }),
    });
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
    expect(screen.queryByText('Este ejercicio no tiene marcas.')).toBeNull();
  });
});
