import { cleanup, screen, within } from '@testing-library/react';
import type userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, type Mock, vi } from 'vitest';
import { createLocalSnapshot, createMemoryStorage } from '../data/localSnapshot';
import type { AthletesRepository } from '../data/ports';
import { AppError } from '../domain/errors';
import type { MemoryBackend } from '../test/memoryRepositories';
import { openAthletes, renderStats, viewSelector } from '../test/renderStats';

// Spec 012 (MEJ-A9, A10, A12, A13): «Mías» / «Atletas» en Estadísticas para el profe,
// con los datos en memoria; «hoy» fijo en 16/12/2026.

async function openAthlete(user: ReturnType<typeof userEvent.setup>, alias: string) {
  await user.click(await screen.findByRole('link', { name: new RegExp(`^${alias}`) }));
}

async function backToList(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
  await screen.findByRole('list', { name: 'Atletas' });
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

const athleteRow = (alias: string) => screen.getByRole('link', { name: new RegExp(`^${alias}`) });

const rowNames = () =>
  within(screen.getByRole('list', { name: 'Atletas' }))
    .getAllByRole('link')
    .map((link) => link.querySelector('.bv-row__name')?.textContent);

describe('Lista de atletas (ATL-A1)', () => {
  it('ATL-A1: cada fila muestra alias, última marca y cantidad de ejercicios', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await screen.findByRole('list', { name: 'Atletas' });
    expect(rowNames()).toEqual(['Beto', 'Ana']);
    const beto = athleteRow('Beto');
    expect(within(beto).getByText('Última marca 01/12/2026')).toBeVisible();
    expect(within(beto).getByText('1 ejercicio')).toBeVisible();
    const ana = athleteRow('Ana');
    expect(within(ana).getByText('Última marca 20/11/2026')).toBeVisible();
    expect(within(ana).getByText('2 ejercicios')).toBeVisible();
  });
});

describe('Cuántos atletas hay (ATL-A8)', () => {
  const counts = async () => {
    const region = await screen.findByRole('region', { name: 'Cantidad de atletas' });
    const values = within(region)
      .getAllByRole('definition')
      .map((value) => value.textContent);
    const labels = within(region)
      .getAllByRole('term')
      .map((label) => label.textContent);
    return { region, ...Object.fromEntries(labels.map((label, i) => [label, values[i]])) };
  };
  const publish = (redeemedBy: string[]) => async (backend: MemoryBackend) => {
    await backend.access.publish({ code: 'BOX234', message: null });
    for (const uid of redeemedBy) await backend.access.redeem(uid, 'BOX234');
  };

  it('ATL-A8: activos los que cargaron el código e inactivos el resto, sin el profe', async () => {
    const { user } = await renderStats({ prepare: publish(['ana']) });
    await openAthletes(user);
    const { region, ...shown } = await counts();
    expect(shown).toEqual({ Activos: '1', Inactivos: '2' });
    expect(region).toHaveTextContent('Activos son los que cargaron el código de acceso.');
    expect(region).not.toHaveTextContent('En la lista');
  });

  it('ATL-A8: sin código publicado todos están activos, y dice quién falta en la lista', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    const { region, ...shown } = await counts();
    expect(shown).toEqual({ Activos: '3', Inactivos: '0' });
    expect(region).toHaveTextContent(
      'Sin un código de acceso publicado, todos cuentan como activos. En la lista falta 1, que todavía no tiene marcas.',
    );
  });

  it('ATL-A8: con más de uno sin marcas lo dice en plural', async () => {
    const { user } = await renderStats({
      prepare: (backend) => backend.account.ensureSeeded('dani', 'Dani', '2026-12-01'),
    });
    await openAthletes(user);
    const { region } = await counts();
    expect(region).toHaveTextContent('En la lista faltan 2, que todavía no tienen marcas.');
  });

  it('ATL-A8: también cuando nadie cargó el código, sin hablar de una lista que no está', async () => {
    const { user } = await renderStats({ prepare: publish([]) });
    await openAthletes(user);
    const { region, ...shown } = await counts();
    expect(shown).toEqual({ Activos: '0', Inactivos: '3' });
    expect(region).not.toHaveTextContent('En la lista');
  });

  it('ATL-A8: buscar no cambia la cantidad, y no está al abrir un atleta', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar atleta' }), 'bet');
    expect(await counts()).toMatchObject({ Activos: '3' });
    await openAthlete(user, 'Beto');
    expect(screen.queryByRole('region', { name: 'Cantidad de atletas' })).toBeNull();
  });
});

describe('Buscar atletas (ATL-A2)', () => {
  it('ATL-A2: filtra mientras se escribe y «Borrar búsqueda» vacía el campo y le devuelve el foco', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    const search = await screen.findByRole('searchbox', { name: 'Buscar atleta' });
    expect(search).toHaveAttribute('placeholder', 'Buscar…');
    expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull();

    await user.type(search, 'bet');
    expect(rowNames()).toEqual(['Beto']);

    await user.click(screen.getByRole('button', { name: 'Borrar búsqueda' }));
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(rowNames()).toEqual(['Beto', 'Ana']);
  });

  it('ATL-A2: sin coincidencias avisa y «Limpiar búsqueda» vuelve a mostrar todos', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar atleta' }), 'zz');
    expect(screen.getByText('No hay atletas que coincidan con «zz».')).toBeVisible();
    expect(screen.queryByRole('list', { name: 'Atletas' })).toBeNull();

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(screen.getByRole('searchbox', { name: 'Buscar atleta' })).toHaveValue('');
    expect(rowNames()).toEqual(['Beto', 'Ana']);
  });
});

describe('Ordenar atletas (ATL-A3)', () => {
  it('ATL-A3: «Recientes» por defecto; «A–Z» ordena por alias y se recuerda en el dispositivo', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    const order = await screen.findByRole('radiogroup', { name: 'Orden' });
    expect(within(order).getByRole('radio', { name: 'Recientes' })).toBeChecked();
    expect(rowNames()).toEqual(['Beto', 'Ana']);

    await user.click(within(order).getByRole('radio', { name: 'A–Z' }));
    expect(rowNames()).toEqual(['Ana', 'Beto']);
    expect(localStorage.getItem('bv-athletes-sort')).toBe('name');

    // Al desmontar y volver a montar sigue «A–Z».
    cleanup();
    const again = await renderStats();
    await openAthletes(again.user);
    expect(
      within(await screen.findByRole('radiogroup', { name: 'Orden' })).getByRole('radio', {
        name: 'A–Z',
      }),
    ).toBeChecked();
    expect(rowNames()).toEqual(['Ana', 'Beto']);
  });
});

describe('Un atleta (ATL-A4)', () => {
  it('ATL-A4: abre la vista del atleta y «Volver a Atletas» vuelve con la búsqueda y el foco en su fila', async () => {
    let list: Mock<AthletesRepository['list']> | undefined;
    const { user } = await renderStats({
      wrapAthletes: (athletes) => {
        list = vi.fn(athletes.list);
        return { ...athletes, list };
      },
    });
    await openAthletes(user);
    await user.click(
      within(await screen.findByRole('radiogroup', { name: 'Orden' })).getByRole('radio', {
        name: 'A–Z',
      }),
    );
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar atleta' }), 'an');
    await openAthlete(user, 'Ana');

    expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toBeVisible();
    expect(await screen.findByRole('heading', { level: 3, name: 'Zercher' })).toBeVisible();
    expect(screen.getByRole('radiogroup', { name: 'Período' })).toBeVisible();
    expect(screen.queryByRole('searchbox', { name: 'Buscar atleta' })).toBeNull();

    await backToList(user);
    expect(screen.getByRole('searchbox', { name: 'Buscar atleta' })).toHaveValue('an');
    expect(rowNames()).toEqual(['Ana']);
    expect(
      within(screen.getByRole('radiogroup', { name: 'Orden' })).getByRole('radio', { name: 'A–Z' }),
    ).toBeChecked();
    expect(athleteRow('Ana')).toHaveFocus();
    expect(list).toHaveBeenCalledTimes(1);
  });
});

describe('Foco al abrir y cerrar un atleta (ATL-A4, ATL-A5)', () => {
  it('ATL-A4: tocar una fila lleva el foco al título del atleta', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await openAthlete(user, 'Ana');
    expect(screen.getByRole('heading', { level: 1, name: 'Ana' })).toHaveFocus();
  });

  it('ATL-A5: sin marcas el foco va al título y, al volver, al buscador', async () => {
    const { user } = await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=carla'],
    });
    await screen.findByText('Este atleta no tiene marcas.');
    expect(screen.getByRole('heading', { level: 1, name: 'Atleta' })).toHaveFocus();
    await backToList(user);
    expect(screen.getByRole('searchbox', { name: 'Buscar atleta' })).toHaveFocus();
  });

  it('ATL-A5: entrar directo a un atleta y volver con «Volver a Atletas» enfoca su fila', async () => {
    const { user } = await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=ana'],
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toHaveFocus();
    await backToList(user);
    expect(athleteRow('Ana')).toHaveFocus();
  });
});

describe('Direcciones de «Atletas» (ATL-A5)', () => {
  function spying(base: AthletesRepository, load?: AthletesRepository['load']) {
    return { list: vi.fn(base.list), load: vi.fn(load ?? base.load) };
  }

  it('ATL-A5: la lista tiene dirección propia', async () => {
    await renderStats({ initialEntries: ['/estadisticas?vista=atletas'] });
    expect(
      within(screen.getByRole('radiogroup', { name: 'Estadísticas de' })).getByRole('radio', {
        name: 'Atletas',
      }),
    ).toBeChecked();
    expect(await screen.findByRole('list', { name: 'Atletas' })).toBeVisible();
  });

  it('ATL-A5: entrar a la dirección de un atleta muestra su vista', async () => {
    await renderStats({ initialEntries: ['/estadisticas?vista=atletas&atleta=ana'] });
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeVisible();
    expect(await screen.findByRole('heading', { level: 3, name: 'Zercher' })).toBeVisible();
  });

  it('ATL-A5: un atleta fuera de la lista no tiene marcas, no se lee y «Volver a Atletas» muestra la lista', async () => {
    let spy: ReturnType<typeof spying> | undefined;
    const { user } = await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=carla'],
      wrapAthletes: (athletes) => {
        spy = spying(athletes);
        return spy;
      },
    });
    expect(await screen.findByText('Este atleta no tiene marcas.')).toBeVisible();
    expect(spy?.load).not.toHaveBeenCalled();

    // Se entró directo: no hay lista atrás en el historial, se la reemplaza.
    await backToList(user);
    expect(rowNames()).toEqual(['Beto', 'Ana']);
  });

  it('ATL-A5: un atleta sin ejercicios con marca muestra el mismo texto', async () => {
    const { user } = await renderStats({
      wrapAthletes: (athletes) => spying(athletes, async () => ({ data: [], readAt: Date.now() })),
    });
    await openAthletes(user);
    await openAthlete(user, 'Beto');
    expect(await screen.findByText('Este atleta no tiene marcas.')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Volver a Atletas' })).toBeVisible();
  });

  it('MEJ-A9: un atleta en la dirección de «Atletas» ve «Mías» y no se lee la lista', async () => {
    let spy: ReturnType<typeof spying> | undefined;
    await renderStats({
      admin: false,
      initialEntries: ['/estadisticas?vista=atletas&atleta=ana'],
      wrapAthletes: (athletes) => {
        spy = spying(athletes);
        return spy;
      },
    });
    expect(await screen.findByRole('region', { name: 'Evolución' })).toBeVisible();
    expect(viewSelector()).toBeNull();
    expect(spy?.list).not.toHaveBeenCalled();
  });
});

describe('Estados de «Atletas» (ATL-A6)', () => {
  const pending = () => new Promise<never>(() => {});
  const offline = async () => Promise.reject(new AppError('NETWORK'));
  const busy = () => document.querySelector('[aria-busy="true"]');

  it('ATL-A6: esqueletos mientras carga la lista, también al entrar por la dirección de un atleta', async () => {
    await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=ana'],
      wrapAthletes: (athletes) => ({ ...athletes, list: pending }),
    });
    expect(busy()).not.toBeNull();
    expect(screen.queryByText('Este atleta no tiene marcas.')).toBeNull();
  });

  it('ATL-A6: esqueletos mientras carga un atleta', async () => {
    await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=ana'],
      wrapAthletes: (athletes) => ({ ...athletes, load: pending }),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Ana' })).toBeVisible();
    expect(busy()).not.toBeNull();
    // ATL-A4: el período es parte de la vista del atleta aunque todavía no lleguen sus ejercicios.
    expect(screen.getByRole('radiogroup', { name: 'Período' })).toBeVisible();
  });

  it('ATL-A6: al reabrir un atleta que falló se muestran esqueletos y no el aviso anterior', async () => {
    const load = vi
      .fn<AthletesRepository['load']>()
      .mockRejectedValueOnce(new AppError('NETWORK'))
      .mockImplementation(pending);
    const { user } = await renderStats({
      wrapAthletes: (athletes) => ({ ...athletes, load }),
    });
    await openAthletes(user);
    await openAthlete(user, 'Ana');
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);

    await backToList(user);
    await openAthlete(user, 'Ana');
    expect(load).toHaveBeenCalledTimes(2);
    expect(busy()).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('ATL-A6: sin señal la lista muestra el mensaje de NETWORK y no el texto vacío', async () => {
    await renderStats({
      initialEntries: ['/estadisticas?vista=atletas'],
      wrapAthletes: (athletes) => ({ ...athletes, list: offline }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
    expect(screen.queryByText('Todavía ningún atleta registró marcas.')).toBeNull();
  });

  it('ATL-A6: sin señal un atleta muestra el mensaje de NETWORK', async () => {
    await renderStats({
      initialEntries: ['/estadisticas?vista=atletas&atleta=ana'],
      wrapAthletes: (athletes) => ({ ...athletes, load: offline }),
    });
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
    expect(screen.queryByText('Este atleta no tiene marcas.')).toBeNull();
  });
});

describe('Estadísticas de atletas (MEJ-A10)', () => {
  it('MEJ-A10: lista solo atletas activos, sin el profe, y no muestra ejercicios hasta abrir uno', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await screen.findByRole('list', { name: 'Atletas' });
    expect(rowNames()).toEqual(['Beto', 'Ana']);
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(screen.queryByRole('region', { name: 'RM por ejercicio' })).toBeNull();
  });

  it('MEJ-A10: por ejercicio, RM vigente, % de evolución y gráfico; ordenados por nombre', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await openAthlete(user, 'Ana');
    await screen.findByRole('heading', { level: 3, name: 'Zercher' });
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

  it('MEJ-A10: abrir otro atleta muestra sus ejercicios', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await openAthlete(user, 'Beto');
    await screen.findByRole('heading', { level: 3, name: 'Clean' });
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Clean',
    ]);
  });

  it('MEJ-A10: el período recalcula el % con las reglas de STA', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await openAthlete(user, 'Ana');
    await screen.findByRole('heading', { level: 3, name: 'Zercher' });
    await user.click(screen.getByRole('radio', { name: '3 meses' }));
    // Base = vigente al inicio del período (80, de enero) → 90: sigue +12,5 %.
    expect(within(card('Zercher')).getByText('+12,5 %')).toBeVisible();
  });
});

describe('Estadísticas de atletas: código de acceso (ACC-A13)', () => {
  const publish = (backend: MemoryBackend) =>
    backend.access.publish({ code: 'BOX234', message: null });

  it('ACC-A13: solo aparecen los que lo cargaron', async () => {
    const { user } = await renderStats({
      prepare: async (backend) => {
        await publish(backend);
        await backend.access.redeem('ana', 'BOX234');
      },
    });
    await openAthletes(user);
    expect(await screen.findByRole('link', { name: /^Ana/ })).toBeVisible();
    expect(screen.queryByRole('link', { name: /^Beto/ })).toBeNull();
  });

  it.each(['atletas', 'ejercicios'])(
    'ACC-A13: si no lo cargó nadie lo dice, en lugar de «no hay marcas»: %s',
    async (vista) => {
      await renderStats({ initialEntries: [`/estadisticas?vista=${vista}`], prepare: publish });
      expect(await screen.findByText('Todavía nadie cargó el código de acceso.')).toBeVisible();
    },
  );
});

describe('Estadísticas de atletas: estados (MEJ-A12)', () => {
  it('MEJ-A12: sin atletas activos muestra el texto vacío', async () => {
    const { user } = await renderStats({ seed: false });
    await openAthletes(user);
    expect(await screen.findByText('Todavía ningún atleta registró marcas.')).toBeVisible();
  });

  it('MEJ-A12: esqueletos mientras carga', async () => {
    const { user } = await renderStats({
      athletes: { list: () => new Promise(() => {}), load: () => new Promise(() => {}) },
    });
    await openAthletes(user);
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('MEJ-A12: un error de carga se muestra con el mensaje del catálogo', async () => {
    const { user } = await renderStats({
      athletes: {
        list: async () => Promise.reject(new AppError('NETWORK')),
        load: async () => ({ data: [], readAt: Date.now() }),
      },
    });
    await openAthletes(user);
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
  });
});

describe('Estadísticas de atletas: lectura acotada (MEJ-A13)', () => {
  // Envuelve el repositorio en memoria para ver qué pide la pantalla.
  function spying(base: AthletesRepository, load?: AthletesRepository['load']) {
    return { list: vi.fn(base.list), load: vi.fn(load ?? base.load) };
  }

  it('MEJ-A13: carga los registros solo del atleta abierto, una vez por atleta', async () => {
    let spy: ReturnType<typeof spying> | undefined;
    const { user } = await renderStats({
      wrapAthletes: (athletes) => {
        spy = spying(athletes);
        return spy;
      },
    });
    await openAthletes(user);
    await screen.findByRole('list', { name: 'Atletas' });
    expect(spy?.load).not.toHaveBeenCalled();

    await openAthlete(user, 'Ana');
    await screen.findByRole('heading', { level: 3, name: 'Zercher' });
    expect(spy?.load.mock.calls).toEqual([['ana']]);
    await backToList(user);
    await openAthlete(user, 'Beto');
    await screen.findByRole('heading', { level: 3, name: 'Clean' });
    await backToList(user);
    await openAthlete(user, 'Ana');
    await screen.findByRole('heading', { level: 3, name: 'Zercher' });
    expect(spy?.load.mock.calls).toEqual([['ana'], ['beto']]);
  });

  it('MEJ-A12: esqueletos mientras cargan los ejercicios del atleta abierto', async () => {
    const { user } = await renderStats({
      wrapAthletes: (athletes) =>
        spying(athletes, (uid) => (uid === 'beto' ? new Promise(() => {}) : athletes.load(uid))),
    });
    await openAthletes(user);
    await openAthlete(user, 'Beto');
    await screen.findByRole('heading', { level: 1, name: 'Beto' });
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('MEJ-A12: un error al cargar un atleta se muestra con el mensaje del catálogo', async () => {
    const { user } = await renderStats({
      wrapAthletes: (athletes) =>
        spying(athletes, async () => Promise.reject(new AppError('NETWORK'))),
    });
    await openAthletes(user);
    await openAthlete(user, 'Ana');
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('NETWORK').message);
    // Se puede volver a la lista y abrir a otro atleta.
    expect(screen.getByRole('link', { name: 'Volver a Atletas' })).toBeVisible();
  });
});

describe('«Atletas» se actualiza una vez por día (ATL-A7)', () => {
  const updated = (when: string) =>
    `Los datos se actualizan una vez por día. Última actualización: ${when}.`;

  it('ATL-A7: la lista avisa cuándo se actualizó y no ofrece actualizar', async () => {
    const { user } = await renderStats();
    expect(screen.queryByText(/Última actualización/)).toBeNull();
    await openAthletes(user);
    expect(await screen.findByText(updated('16/12/2026 a las 10:00'))).toBeVisible();
    expect(screen.queryByRole('button', { name: /actualizar/i })).toBeNull();
  });

  it('ATL-A7: también avisa si todavía no hay atletas con marcas', async () => {
    const { user } = await renderStats({ seed: false });
    await openAthletes(user);
    expect(await screen.findByText(updated('16/12/2026 a las 10:00'))).toBeVisible();
  });

  it('ATL-A7: cada atleta muestra la fecha de su propia lectura', async () => {
    const { user } = await renderStats();
    await openAthletes(user);
    await screen.findByRole('list', { name: 'Atletas' });
    vi.setSystemTime(new Date(2026, 11, 16, 18, 30));
    await openAthlete(user, 'Ana');
    await screen.findByRole('heading', { level: 3, name: 'Zercher' });
    expect(screen.getByText(updated('16/12/2026 a las 18:30'))).toBeVisible();

    await backToList(user);
    expect(screen.getByText(updated('16/12/2026 a las 10:00'))).toBeVisible();
  });

  it('ATL-A7: ir a «Mías» y volver a «Atletas» no lee de nuevo la lista ni el atleta', async () => {
    const list = vi.fn<AthletesRepository['list']>();
    const load = vi.fn<AthletesRepository['load']>();
    const { user } = await renderStats({
      wrapAthletes: (athletes) => {
        list.mockImplementation(athletes.list);
        load.mockImplementation(athletes.load);
        return createLocalSnapshot(createMemoryStorage()).wrapAthletes({ list, load });
      },
    });
    for (let visit = 0; visit < 2; visit++) {
      await openAthletes(user);
      await openAthlete(user, 'Ana');
      await screen.findByRole('heading', { level: 3, name: 'Zercher' });
      await user.click(screen.getByRole('link', { name: 'Volver a Atletas' }));
      await user.click(await screen.findByRole('radio', { name: 'Mías' }));
      await screen.findByRole('region', { name: 'Evolución' });
    }
    expect(list).toHaveBeenCalledTimes(1);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
