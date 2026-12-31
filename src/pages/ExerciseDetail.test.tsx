import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import type { CreateExerciseInput, ExerciseDetail, ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { formatDate, todayLocal } from '../domain/format';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';
import { ExerciseDetailPage } from './ExerciseDetail';

// jsdom no dibuja: la imagen se prueba en lib/markImage.test.ts y en e2e/share-mark.spec.ts.
vi.mock('../lib/markImage', () => ({
  loadBoxLogo: async () => {},
  renderMark: async () => new File(['x'], 'rm.png', { type: 'image/png' }),
}));

const common = (overrides: Partial<CreateExerciseInput> = {}): CreateExerciseInput => ({
  name: 'Clean & Jerk',
  gimnastico: false,
  observacion: null,
  dolor: false,
  entry: { rmKg: 72.5, reps: null, date: '2026-12-10', comment: 'con cinturón' },
  ...overrides,
});

/**
 * Detalle con sesión y cuenta precargada. `prepare` arma los datos antes de
 * renderizar y devuelve el id a abrir.
 */
async function setup(
  prepare: (repo: ExercisesRepository, backend: MemoryBackend) => Promise<string>,
  { admin = false, state = null }: { admin?: boolean; state?: unknown } = {},
) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'ana', displayName: 'Ana' })),
  );
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  const repo = repositories.exercises('ana');
  if (admin) backend.setAdmin('ana');
  const id = await prepare(repo, backend);
  const value = { ...repositories, exercises: () => repo };
  render(
    <RepositoriesProvider value={value}>
      <SessionProvider>
        <MemoryRouter
          initialEntries={[{ pathname: `/exercises/${encodeURIComponent(id)}`, state }]}
        >
          <LocationState />
          <Routes>
            <Route path="/" element={<h1>Home</h1>} />
            <Route path="/exercises/:id" element={<ExerciseDetailPage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { user: userEvent.setup(), repo, id, backend };
}

function LocationState() {
  return <output data-testid="state">{JSON.stringify(useLocation().state)}</output>;
}

async function create(repo: ExercisesRepository, input: CreateExerciseInput = common()) {
  return (await repo.create(input)).value;
}

function detail(repo: ExercisesRepository, id: string) {
  return new Promise<ExerciseDetail | null>((resolve) => {
    const stop = repo.watchDetail(
      id,
      (value) => {
        stop();
        resolve(value);
      },
      () => {},
    );
  });
}

const title = (name: string) => screen.findByRole('heading', { level: 1, name });
const baseCard = () => screen.getByRole('region', { name: /RM base|Máximo de reps/ });
const dial = () => screen.getByRole('img', { name: /% de/ });
const calculator = () => screen.queryByRole('region', { name: 'Carga calculada' });
const myNotes = () => screen.queryByRole('button', { name: 'Mis notas' });
const coachNotes = () => screen.queryByRole('button', { name: 'Notas de la profe' });

const historyToggle = () => screen.getByRole('button', { name: 'Historial' });
/** La lista, también con la card cerrada. */
const historyList = () => screen.getByRole('list', { name: 'Historial', hidden: true });

/** REG-A9: el historial arranca plegado. */
async function openHistory(user: ReturnType<typeof userEvent.setup>) {
  await user.click(historyToggle());
  return historyList();
}

/** Cada uno está en pantalla después del anterior. */
function expectInOrder(nodes: (Element | null)[]) {
  for (const [i, node] of nodes.slice(1).entries()) {
    expect(nodes[i]?.compareDocumentPosition(node as Element)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  }
}

describe('Detalle de ejercicio (EJE-A19)', () => {
  beforeEach(() => localStorage.clear());

  it('muestra link, acciones, título y la base vigente', async () => {
    const { id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.getByRole('link', { name: 'Volver a Ejercicios' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Editar ejercicio' })).toHaveAttribute(
      'href',
      `/exercises/${id}/edit`,
    );
    expect(screen.getByRole('button', { name: 'Eliminar ejercicio' })).toBeInTheDocument();
    expect(screen.queryByText('Gimnástico')).not.toBeInTheDocument();

    const card = within(baseCard());
    expect(card.getByText('Vigente')).toBeInTheDocument();
    expect(card.getByText('72,5')).toBeInTheDocument();
    expect(card.getByText('kg')).toBeInTheDocument();
    expect(card.getByText('10/12/2026')).toBeInTheDocument();
    // CAL-A1, A6: en comunes, la calculadora arranca sobre la base.
    expect(calculator()).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 72,5 kg: 58 kg, carga nivel 3');
  });

  it('muestra la observación y la caja de dolor', async () => {
    await setup((repo) => create(repo, common({ observacion: 'Agarre ancho', dolor: true })));
    await title('Clean & Jerk');
    expect(screen.getByText('Agarre ancho')).toBeInTheDocument();
    expect(screen.getByText('Genera dolor')).toBeInTheDocument();
  });

  it('EJE-A19: «Mis notas» arranca plegada y su encabezado la muestra y la oculta', async () => {
    const { user } = await setup((repo) => create(repo, common({ observacion: 'Agarre ancho' })));
    await title('Clean & Jerk');
    const toggle = myNotes() as HTMLElement;
    const note = screen.getByText('Agarre ancho');
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(note).not.toBeVisible();
    expect(
      document.getElementById(toggle.getAttribute('aria-controls') as string),
    ).toContainElement(note);

    await user.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(note).toBeVisible();

    await user.click(toggle);
    expect(note).not.toBeVisible();
  });

  it('EJE-A19: el comentario del RM vigente va en «Mis notas», no en la card de base', async () => {
    const { user } = await setup((repo) => create(repo, common({ observacion: 'Agarre ancho' })));
    await title('Clean & Jerk');
    expect(within(baseCard()).queryByText('con cinturón')).toBeNull();
    await user.click(myNotes() as HTMLElement);
    const panel = document.getElementById(myNotes()?.getAttribute('aria-controls') as string);
    expect([...(panel?.children ?? [])].map((note) => note.textContent)).toEqual([
      'Agarre ancho',
      'con cinturón',
    ]);
  });

  it('EJE-A19: lo que escribió la profe va aparte, en «Notas de la profe»', async () => {
    const { user } = await setup(async (repo, backend) => {
      const id = await catalogSnatch([], { observacion: 'Agarre en gancho' })(repo, backend);
      await repo.addEntry(id, { rmKg: 60, reps: null, date: '2026-12-01', comment: 'sin straps' });
      return id;
    });
    await title('Snatch');
    expect(coachNotes()).toHaveAttribute('aria-expanded', 'false');
    await user.click(coachNotes() as HTMLElement);
    expect(screen.getByText('Agarre en gancho')).toBeVisible();
    // Cada una se abre sola.
    const historyRow = historyList();
    const mine = screen.getAllByText('sin straps').find((node) => !historyRow.contains(node));
    expect(mine).not.toBeVisible();
    await user.click(myNotes() as HTMLElement);
    expect(mine).toBeVisible();
  });

  it('EJE-A19: cada sección de notas está solo si hay algo escrito', async () => {
    await setup(catalogSnatch([[60, '2026-12-01']], { observacion: 'Agarre en gancho' }));
    await title('Snatch');
    expect(myNotes()).toBeNull();
    expect(coachNotes()).not.toBeNull();
  });

  it('EJE-A19: sin nada escrito no hay ninguna', async () => {
    await setup((repo) => create(repo, common({ entry: { ...common().entry, comment: '' } })));
    await title('Clean & Jerk');
    expect(myNotes()).toBeNull();
    expect(coachNotes()).toBeNull();
  });

  it('USO-A4: base, dial, porcentajes, personalizado, notas, series, estimación e historial', async () => {
    await setup(async (repo, backend) => {
      const id = await catalogSnatch([], { observacion: 'Agarre en gancho' })(repo, backend);
      await repo.addEntry(id, { rmKg: 60, reps: null, date: '2026-12-01', comment: 'sin straps' });
      return id;
    });
    await title('Snatch');
    expectInOrder([
      baseCard(),
      dial(),
      screen.getByRole('button', { name: /^65 %/ }),
      screen.getByRole('textbox', { name: 'Porcentaje personalizado' }),
      myNotes(),
      coachNotes(),
      screen.getByRole('button', { name: 'Mis Series' }),
      screen.getByRole('button', { name: 'Estimación de RM' }),
      screen.getByRole('heading', { name: 'Historial' }),
    ]);
  });

  it('USO-A4: «Genera dolor» sigue arriba, debajo de la card de base', async () => {
    await setup((repo) => create(repo, common({ dolor: true })));
    await title('Clean & Jerk');
    expectInOrder([baseCard(), screen.getByText('Genera dolor'), dial()]);
  });

  it('USO-A4: en un gimnástico las notas van debajo de la card de base', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          gimnastico: true,
          observacion: 'Agarre ancho',
          entry: { rmKg: null, reps: 12, date: '2026-12-10', comment: null },
        }),
      ),
    );
    await title('Clean & Jerk');
    expectInOrder([baseCard(), myNotes(), screen.getByRole('heading', { name: 'Historial' })]);
  });

  it('sin observación ni dolor no muestra sus cajas', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.queryByText('Genera dolor')).not.toBeInTheDocument();
  });

  it('gimnástico: badge, máximo de reps y sin calculadora (CAL-A1, A2)', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          name: 'Muscle-up',
          gimnastico: true,
          entry: { rmKg: null, reps: 12, date: '2026-12-10', comment: '' },
        }),
      ),
    );
    await title('Muscle-up');
    expect(screen.getByText('Gimnástico')).toBeInTheDocument();
    const card = within(baseCard());
    expect(card.getByText('Máximo de reps')).toBeInTheDocument();
    expect(card.getByText('12')).toBeInTheDocument();
    expect(card.getByText('reps')).toBeInTheDocument();
    expect(calculator()).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar nueva marca' })).toBeInTheDocument();
  });

  it('común pasado a gimnástico: lee reps y oculta la calculadora aunque haya RM (EJE-A16)', async () => {
    await setup(async (repo) => {
      const id = await create(repo);
      await repo.updateMeta(id, { gimnastico: true, observacion: null, dolor: false });
      return id;
    });
    await title('Clean & Jerk');
    const card = within(baseCard());
    expect(card.getByText('Máximo de reps')).toBeInTheDocument();
    expect(card.getByText('—')).toBeInTheDocument();
    expect(calculator()).not.toBeInTheDocument();
  });

  it('gimnástico sin reps muestra «— reps» (CAL-A2)', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          name: 'Muscle-up',
          gimnastico: true,
          entry: { rmKg: null, reps: null, date: '2026-12-10', comment: '' },
        }),
      ),
    );
    await title('Muscle-up');
    expect(within(baseCard()).getByText('—')).toBeInTheDocument();
  });

  it('común con base sin RM: «— kg» y sin calculadora (plan FE-4, decisión 5)', async () => {
    await setup(async (repo) => {
      const id = await create(
        repo,
        common({
          gimnastico: true,
          entry: { rmKg: null, reps: 8, date: '2026-12-10', comment: '' },
        }),
      );
      await repo.updateMeta(id, { gimnastico: false, observacion: null, dolor: false });
      return id;
    });
    await title('Clean & Jerk');
    const card = within(baseCard());
    expect(card.getByText('RM base')).toBeInTheDocument();
    expect(card.getByText('—')).toBeInTheDocument();
    expect(calculator()).not.toBeInTheDocument();
  });

  it('mientras carga muestra el esqueleto', async () => {
    await setup(async (repo) => {
      const id = await create(repo);
      vi.spyOn(repo, 'watchDetail').mockImplementation(() => () => {});
      return id;
    });
    await screen.findByRole('link', { name: 'Volver a Ejercicios' });
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
  });
});

describe('Encabezado y badges (USO-A14)', () => {
  it('USO-A14: los badges van en la card de base', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          name: 'Muscle-up',
          gimnastico: true,
          entry: { rmKg: null, reps: 5, date: '2026-12-01', comment: null },
        }),
      ),
    );
    await title('Muscle-up');
    expect(within(baseCard()).getByText('Gimnástico')).toBeInTheDocument();
    expect(within(baseCard()).getByText('Vigente')).toBeInTheDocument();
  });
});

describe('Ejercicio inexistente (EJE-A20)', () => {
  it('muestra el estado vacío con la salida a la Home', async () => {
    const { user } = await setup(async () => 'no-existe');
    expect(
      await screen.findByRole('heading', { name: 'No encontramos ese ejercicio' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Puede que lo hayas eliminado.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Ir a mis ejercicios' }));
    expect(await title('Home')).toBeInTheDocument();
  });
});

describe('Sin imágenes de técnica (v2, FE-10)', () => {
  it('un ejercicio que tenía imagen en la v1 ya no ofrece botón ni imagen', async () => {
    await setup((repo) => create(repo, common({ name: 'Back SQ' })));
    await title('Back SQ');
    expect(screen.queryByRole('button', { name: 'Ver técnica del ejercicio' })).toBeNull();
    expect(screen.queryByRole('img', { name: /Demostración/ })).toBeNull();
  });
});

describe('Eliminar desde el detalle (EJE-A18)', () => {
  it('cancelar no borra', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Eliminar ejercicio' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Clean & Jerk»?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borra el ejercicio con todo su historial. No se puede deshacer.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await detail(repo, id)).not.toBeNull();
  });

  it('entre el borrado y la navegación no muestra «No encontramos»', async () => {
    let finish = () => {};
    const { user } = await setup(async (repo) => {
      const id = await create(repo);
      const original = repo.remove.bind(repo);
      // El snapshot `null` llega ya; la promesa de `remove` resuelve después.
      vi.spyOn(repo, 'remove').mockImplementation(async (target) => {
        const result = await original(target);
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        return result;
      });
      return id;
    });
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Eliminar ejercicio' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
    expect(screen.queryByText('No encontramos ese ejercicio')).not.toBeInTheDocument();
    act(() => finish());
    expect(await title('Home')).toBeInTheDocument();
  });

  it('confirmar borra y vuelve a la Home', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Eliminar ejercicio' }));
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await title('Home')).toBeInTheDocument();
    expect(await detail(repo, id)).toBeNull();
  });
});

describe('Títulos de las secciones plegables', () => {
  it.each([
    ['EJE-A19', 'Mis notas', 'Lo que querés recordar la próxima vez que entrenes.'],
    [
      'EJE-A19',
      'Notas de la profe',
      'Indicaciones de la profe para entrenar mejor este ejercicio.',
    ],
    ['SER-A1', 'Mis Series', 'Cada serie te acerca a tu próximo RM. Anotá repeticiones y carga.'],
    [
      'EST-A1',
      'Estimación de RM',
      'Una serie alcanza para estimar tu RM y tener un punto de partida.',
    ],
    ['REG-A9', 'Historial', 'Seguí la evolución de tus marcas: cada suba y cada baja cuentan.'],
  ])('%s: «%s» lleva ícono y dice para qué sirve, también cerrada', async (_id, name, hint) => {
    const { user } = await setup(async (repo, backend) => {
      const id = await catalogSnatch([], { observacion: 'Agarre en gancho' })(repo, backend);
      await repo.addEntry(id, { rmKg: 60, reps: null, date: '2026-12-01', comment: 'sin straps' });
      return id;
    });
    await title('Snatch');
    const toggle = screen.getByRole('button', { name });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    expect(toggle).toHaveTextContent(new RegExp(`^${name}$`));
    expect(toggle.querySelector('.bv-collapse__icon')).toHaveAttribute('aria-hidden', 'true');
    expect(toggle).toHaveAccessibleDescription(hint);
    expect(screen.getByText(hint)).toBeVisible();
    await user.click(toggle);
    expect(screen.getByText(hint)).toBeVisible();
  });
});

describe('Historial y base (REG-A9, CAL-A8)', () => {
  const HINT = 'Tocá un RM para ver sus series';

  /** El vigente de 72,5 y uno viejo de 100, con las series de cada uno. */
  const withHistory =
    ({ current = 0, old = 0 }: { current?: number; old?: number } = {}) =>
    async (repo: ExercisesRepository) => {
      const id = await create(repo);
      await repo.addEntry(id, { rmKg: 100, reps: null, date: '2026-11-01', comment: 'viejo' });
      const entries = (await detail(repo, id))?.entries ?? [];
      for (const [index, count] of [current, old].entries()) {
        for (let i = 0; i < count; i += 1) {
          await repo.addSerie(id, entries[index]?.id as string, {
            reps: i + 1,
            kg: 50,
            date: '2026-11-20',
          });
        }
      }
      return id;
    };
  const rows = () =>
    screen.getAllByRole('listitem').filter((item) => item.parentElement === historyList());

  it('REG-A9: es una card plegable como «Mis Series»: arranca cerrada y no se recuerda', async () => {
    const { user } = await setup(withHistory());
    await title('Clean & Jerk');
    expect(historyToggle()).toHaveAttribute('aria-expanded', 'false');
    expect(historyList()).not.toBeVisible();
    expect(historyList().closest('section')).toHaveClass('bv-card');
    await user.click(historyToggle());
    expect(historyToggle()).toHaveAttribute('aria-expanded', 'true');
    expect(historyList()).toBeVisible();
    await user.click(historyToggle());
    expect(historyList()).not.toBeVisible();
  });

  it('REG-A9: abierto, sigue abierto al registrar otro RM', async () => {
    const { user, repo, id } = await setup(withHistory());
    await title('Clean & Jerk');
    await openHistory(user);
    await act(() => repo.addEntry(id, { rmKg: 80, reps: null, date: '2026-12-12', comment: null }));
    expect(rows()).toHaveLength(3);
    expect(historyList()).toBeVisible();
  });

  it('REG-A9, SER-A9: lista los registros con el vigente marcado; sin series no hay nada que tocar', async () => {
    const { user } = await setup(withHistory());
    await title('Clean & Jerk');
    await openHistory(user);
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent(formatDate('2026-12-10'));
    expect(rows()[0]).toHaveTextContent('Vigente');
    expect(rows()[1]).not.toHaveTextContent('Vigente');
    const list = within(historyList());
    expect(list.queryByRole('button')).toBeNull();
    expect(screen.queryByText(HINT)).toBeNull();
    expect(screen.queryByText('Tocá uno para usarlo de base')).toBeNull();
  });

  it('CAL-A8, SER-A8, A9: tocar un RM viejo muestra sus series y no cambia la calculadora', async () => {
    const { user } = await setup(withHistory({ old: 3 }));
    await title('Clean & Jerk');
    await openHistory(user);
    expect(screen.getByText(HINT)).toBeVisible();
    await user.click(within(rows()[1] as HTMLElement).getByRole('button', { name: /3 series/ }));
    const series = screen.getByRole('list', { name: 'Series del RM del 01/11/2026' });
    expect(within(series).getAllByRole('listitem')).toHaveLength(3);
    // Sin tacho: se van con su RM.
    expect(within(series).queryByRole('button')).toBeNull();
    const card = within(baseCard());
    expect(card.getByText('Vigente')).toBeInTheDocument();
    expect(card.getByText('72,5')).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 72,5 kg: 58 kg, carga nivel 3');
  });

  it('SER-A8: las del vigente también se despliegan en el historial', async () => {
    const { user } = await setup(withHistory({ current: 1 }));
    await title('Clean & Jerk');
    await openHistory(user);
    await user.click(within(rows()[0] as HTMLElement).getByRole('button', { name: /1 serie/ }));
    expect(screen.getByRole('list', { name: 'Series del RM del 10/12/2026' })).toBeInTheDocument();
  });

  it('en modo gimnástico el historial no ofrece ver series', async () => {
    const { user, repo, id } = await setup(withHistory({ old: 3 }));
    await title('Clean & Jerk');
    await openHistory(user);
    await act(() => repo.updateMeta(id, { gimnastico: true, observacion: null, dolor: false }));
    expect(screen.queryByText(HINT)).toBeNull();
    expect(within(historyList()).queryByRole('button')).toBeNull();
  });
});

describe('Registrar nueva marca (REG-A10)', () => {
  it('el botón usa el acento suave del chip de carga elegido (variante soft)', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toHaveAttribute(
      'data-variant',
      'soft',
    );
  });

  it('guardar crea el registro, que pasa a ser la base, y cierra el formulario vacío', async () => {
    const { user, repo, id } = await setup((repo) =>
      create(repo, common({ entry: { rmKg: 72.5, reps: null, date: '2026-01-10', comment: '' } })),
    );
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    const rm = screen.getByRole('textbox', { name: 'RM (kg)' });
    expect(rm).toHaveFocus();
    expect(screen.getByLabelText('Fecha')).toHaveValue(todayLocal());
    expect(screen.getByLabelText('Comentario (opcional)')).toHaveAttribute('enterkeyhint', 'go');
    await user.type(rm, '80');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.queryByRole('textbox', { name: 'RM (kg)' })).not.toBeInTheDocument();
    expect(await within(baseCard()).findByText('80')).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 80 kg: 64 kg, carga nivel 3');
    expect((await detail(repo, id))?.entries).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('');
  });

  it('REG-A10, SER-A9: una marca con fecha vieja se guarda, pero la base sigue siendo la vigente', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '60');
    const date = screen.getByLabelText('Fecha');
    await user.clear(date);
    await user.type(date, '2026-01-01');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    const history = await openHistory(user);
    expect(await within(history).findByText('01/01/2026')).toBeInTheDocument();
    const card = within(baseCard());
    expect(card.getByText('72,5')).toBeInTheDocument();
    expect(card.getByText('Vigente')).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 72,5 kg: 58 kg, carga nivel 3');
  });

  it('informa todos los errores juntos y no guarda', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    await user.clear(screen.getByLabelText('Fecha'));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Ingresá un número mayor a 0')).toBeInTheDocument();
    expect(screen.getByLabelText('Fecha')).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveFocus();
    expect((await detail(repo, id))?.entries).toHaveLength(1);
  });

  it('doble toque en Guardar crea un solo registro', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '80');
    await user.dblClick(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('80')).toBeInTheDocument();
    expect((await detail(repo, id))?.entries).toHaveLength(2);
  });

  it('cancelar cierra sin guardar y vacía', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '80');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('textbox', { name: 'RM (kg)' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toHaveFocus();
    expect((await detail(repo, id))?.entries).toHaveLength(1);
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('');
  });
});

describe('Registrar siempre a mano (USO-A6, A7)', () => {
  beforeEach(() => localStorage.clear());

  const registerButton = () => screen.queryByRole('button', { name: 'Registrar nuevo RM' });

  async function register(user: ReturnType<typeof userEvent.setup>, kg: string, date?: string) {
    await user.click(registerButton() as HTMLElement);
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), kg);
    if (date) {
      await user.clear(screen.getByLabelText('Fecha'));
      await user.type(screen.getByLabelText('Fecha'), date);
    }
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
  }

  it('USO-A6: el botón va en la barra fija, y con el formulario abierto no está', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(registerButton()?.closest('.bv-cta-bar--fixed')).not.toBeNull();
    await user.click(registerButton() as HTMLElement);
    expect(registerButton()).toBeNull();
    // Sin botón, la barra no pinta nada encima del formulario.
    expect(document.querySelector('.bv-cta-bar--fixed')).toHaveAttribute('data-idle');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(document.querySelector('.bv-cta-bar--fixed')).not.toHaveAttribute('data-idle');
  });

  it('USO-A7: guardar confirma y compara con la marca anterior, también sin señal', async () => {
    const { user, backend } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    const status = document.querySelector('.bv-cta-bar--fixed [role="status"]');
    expect(status).toBeEmptyDOMElement();
    backend.setOnline(false);
    await register(user, '75');
    expect(status).toHaveTextContent('Guardado: +2,5 kg contra tu marca anterior.');
    expect(registerButton()).toHaveFocus();
  });

  it('USO-A7: con fecha vieja compara con la anterior a esa fecha, no con la vigente', async () => {
    const { user } = await setup(async (repo) => {
      const id = await create(repo);
      await repo.addEntry(id, { rmKg: 50, reps: null, date: '2026-01-01', comment: null });
      return id;
    });
    await title('Clean & Jerk');
    await register(user, '60', '2026-06-01');
    expect(screen.getByText('Guardado: +10 kg contra tu marca anterior.')).toBeInTheDocument();
  });

  it('USO-A7: abrir el formulario de nuevo saca el aviso', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await register(user, '72,5');
    expect(screen.getByText('Guardado: igual que tu marca anterior.')).toBeInTheDocument();
    await user.click(registerButton() as HTMLElement);
    expect(screen.queryByText(/^Guardado/)).toBeNull();
  });

  it('USO-A7: editar un registro no muestra el aviso', async () => {
    const { user } = await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    await openHistory(user);
    await user.click(screen.getByRole('button', { name: 'Editar registro del 01/12/2026' }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.queryByText(/^Guardado/)).toBeNull();
  });
});

describe('Compartir una marca (spec 019)', () => {
  beforeEach(() => localStorage.clear());

  const shareButton = () => screen.queryByRole('button', { name: /^Compartir mi/ });
  const offer = (name: string) => screen.queryByRole('button', { name });
  const dialog = () => screen.queryByRole('dialog', { name: /^Compartir mi/ });

  async function register(user: ReturnType<typeof userEvent.setup>, value: string, date?: string) {
    await user.click(screen.getByRole('button', { name: /^Registrar/ }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), value);
    if (date) {
      await user.clear(screen.getByLabelText('Fecha'));
      await user.type(screen.getByLabelText('Fecha'), date);
    }
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
  }

  it('COM-A4: debajo del redondeo se comparte la marca vigente cuando se quiera', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(shareButton()).toHaveAccessibleName('Compartir mi RM');
    expect(shareButton()).toHaveAccessibleDescription(
      "Compartí tu RM en otras apps, obtené una captura de tu RM y no te olvides de etiquetar a Don't Quit.",
    );
    const calculator = screen.getByRole('region', { name: 'Carga calculada' });
    expect(calculator.nextElementSibling).toBe(shareButton());
    expect(within(baseCard()).queryByRole('button')).toBeNull();
    await user.click(shareButton() as HTMLElement);
    expect(dialog()).toHaveTextContent('Mi RM de Clean & Jerk: 72,5 kg, y voy por más.');
    expect(screen.getByRole('img', { name: 'Mi RM: Clean & Jerk, 72,5 kg' })).toBeInTheDocument();
  });

  it('COM-A4: en gimnástico comparte las reps; sin valor que mostrar no está', async () => {
    const gym = (reps: number | null) =>
      common({ gimnastico: true, entry: { rmKg: null, reps, date: '2026-12-10', comment: null } });
    const { user } = await setup((repo) => create(repo, gym(12)));
    await title('Clean & Jerk');
    expect(shareButton()).toHaveAccessibleName('Compartir mi marca');
    expect(shareButton()).toHaveAccessibleDescription(
      "Compartí tu marca en otras apps, obtené una captura de tu marca y no te olvides de etiquetar a Don't Quit.",
    );
    await user.click(shareButton() as HTMLElement);
    expect(dialog()).toHaveTextContent('Mi máximo de Clean & Jerk: 12 reps, y voy por más.');
  });

  it('COM-A4: un gimnástico sin reps cargadas no tiene qué compartir', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          gimnastico: true,
          entry: { rmKg: null, reps: null, date: '2026-12-10', comment: null },
        }),
      ),
    );
    await title('Clean & Jerk');
    expect(shareButton()).toBeNull();
  });

  it('COM-A5: una marca que supera a todas ofrece compartirla, sin señal y sin tomar el foco', async () => {
    const { user, backend } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    backend.setOnline(false);
    await register(user, '75');
    expect(screen.getByText('¿Compartís tu nuevo RM?')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toHaveFocus();

    await user.click(offer('Compartir') as HTMLElement);
    expect(dialog()).toHaveTextContent(
      '¡Nuevo RM! 75 kg en Clean & Jerk, 2,5 kg más que mi mejor marca.',
    );
    expect(screen.queryByText('¿Compartís tu nuevo RM?')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    // El botón que lo abrió ya no está: el foco no se pierde.
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toHaveFocus();
  });

  it('COM-A5: «Ahora no» saca el aviso', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await register(user, '75');
    await user.click(offer('Ahora no') as HTMLElement);
    expect(screen.queryByText(/^Guardado/)).toBeNull();
    expect(dialog()).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toHaveFocus();
  });

  it('COM-A5: la primera marca también se ofrece', async () => {
    const { user } = await setup(catalogSnatch([]));
    await title('Snatch');
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '40');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(offer('Compartir') as HTMLElement);
    expect(dialog()).toHaveTextContent('¡Nuevo RM! 40 kg en Snatch. Gracias');
  });

  it.each([
    ['igual', '72,5', undefined],
    ['más baja', '60', undefined],
    ['más alta pero con fecha vieja', '90', '2026-01-01'],
  ])('COM-A5: %s: avisa que se guardó y no ofrece compartir', async (_case, kg, date) => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await register(user, kg, date);
    expect(screen.getByText(/^Guardado/)).toBeInTheDocument();
    expect(offer('Compartir')).toBeNull();
  });

  it('COM-A5: recién creado con su primera marca lo ofrece, y al recargar ya no', async () => {
    await setup((repo) => create(repo), { state: { created: true } });
    await title('Clean & Jerk');
    expect(screen.getByText('¿Compartís tu nuevo RM?')).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('null'));
    expect(screen.getByText('¿Compartís tu nuevo RM?')).toBeInTheDocument();
  });
});

describe('Mejor marca y diferencias (USO-A8, A9)', () => {
  beforeEach(() => localStorage.clear());

  const best = () => within(baseCard()).queryByText(/Mejor marca/);
  const history = (marks: [number, string][]) => setup(catalogSnatch(marks));

  it('USO-A8: si la vigente es menor que la mejor, la card suma la mejor y su fecha', async () => {
    await history([
      [117.5, '2026-11-03'],
      [105, '2026-12-01'],
    ]);
    await title('Snatch');
    expect(best()).toHaveTextContent('Mejor marca: 117,5 kg · 03/11/2026');
    // La base sigue siendo la vigente (REG-A6).
    expect(within(baseCard()).getByText('105')).toBeInTheDocument();
  });

  it('USO-A8: si la vigente es la mejor, o la iguala, no se muestra', async () => {
    await history([
      [100, '2026-11-03'],
      [100, '2026-12-01'],
    ]);
    await title('Snatch');
    expect(best()).toBeNull();
  });

  it('USO-A8: en gimnásticos va en reps', async () => {
    await setup(async (repo, backend) => {
      const id = await catalogSnatch([], { gimnastico: true })(repo, backend);
      await repo.addEntry(id, { rmKg: null, reps: 12, date: '2026-11-03', comment: null });
      await repo.addEntry(id, { rmKg: null, reps: 9, date: '2026-12-01', comment: null });
      return id;
    });
    await title('Snatch');
    expect(best()).toHaveTextContent('Mejor marca: 12 reps · 03/11/2026');
  });

  it('USO-A9: cada registro muestra la diferencia con el anterior; el más viejo, no', async () => {
    await history([
      [100, '2026-01-01'],
      [102.5, '2026-02-01'],
      [102.5, '2026-03-01'],
      [97.5, '2026-12-01'],
    ]);
    await title('Snatch');
    const changes = within(historyList())
      .getAllByRole('listitem', { hidden: true })
      .map((li) => li.querySelector('.bv-hrow__change')?.textContent ?? null);
    expect(changes).toEqual(['−5\u00a0kg', 'igual', '+2,5\u00a0kg', null]);
  });
});

describe('Evolución en la card de base (CAL-A11)', () => {
  beforeEach(() => localStorage.clear());

  const evolution = () => within(baseCard()).queryByText('Evolución')?.parentElement ?? null;

  it('CAL-A11: con más de una marca muestra el % desde la primera, como «Todo» en Estadísticas', async () => {
    await setup(
      catalogSnatch([
        [100, '2026-01-01'],
        [105, '2026-06-01'],
        [110, '2026-12-01'],
      ]),
    );
    await title('Snatch');
    expect(evolution()).toHaveTextContent('Evolución +10 %');
  });

  it('CAL-A11: con una sola marca no se muestra', async () => {
    await setup(catalogSnatch([[100, '2026-12-01']]));
    await title('Snatch');
    expect(evolution()).toBeNull();
  });

  it('CAL-A11: aparece al registrar la segunda marca', async () => {
    const { repo } = await setup(catalogSnatch([[100, '2026-01-01']]));
    await title('Snatch');
    await act(() =>
      repo.addEntry('snatch', { rmKg: 90, reps: null, date: '2026-12-01', comment: null }),
    );
    expect(evolution()).toHaveTextContent('Evolución −10 %');
  });

  it('CAL-A11: en gimnásticos compara reps', async () => {
    await setup(async (repo, backend) => {
      const id = await catalogSnatch([], { gimnastico: true })(repo, backend);
      await repo.addEntry(id, { rmKg: null, reps: 10, date: '2026-11-03', comment: null });
      await repo.addEntry(id, { rmKg: null, reps: 12, date: '2026-12-01', comment: null });
      return id;
    });
    await title('Snatch');
    expect(evolution()).toHaveTextContent('Evolución +20 %');
  });

  it('CAL-A11: si la vigente no tiene valor en el modo actual («—»), no se muestra', async () => {
    await setup(async (repo) => {
      const id = await create(
        repo,
        common({ entry: { rmKg: 100, reps: null, date: '2026-01-01', comment: null } }),
      );
      await repo.addEntry(id, { rmKg: 110, reps: null, date: '2026-06-01', comment: null });
      const meta = { observacion: null, dolor: false };
      await repo.updateMeta(id, { ...meta, gimnastico: true });
      await repo.addEntry(id, { rmKg: null, reps: 8, date: '2026-12-01', comment: null });
      await repo.updateMeta(id, { ...meta, gimnastico: false });
      return id;
    });
    await title('Clean & Jerk');
    expect(within(baseCard()).getByText('—')).toBeInTheDocument();
    expect(evolution()).toBeNull();
  });
});

type CatalogOptions = { gimnastico?: boolean; observacion?: string | null; deleted?: boolean };

/** Snatch del catálogo del profe; `marks` son las marcas del atleta (kg, fecha). */
function catalogSnatch(marks: [number, string][] = [], options: CatalogOptions = {}) {
  return async (repo: ExercisesRepository, backend: MemoryBackend) => {
    const item = { id: 'snatch', name: 'Snatch', gimnastico: false, observacion: null };
    backend.putCatalogItem({ ...item, ...options, deleted: false });
    for (const [rmKg, date] of marks) {
      await repo.addEntry('snatch', { rmKg, reps: null, date, comment: null });
    }
    if (options.deleted) backend.putCatalogItem({ ...item, ...options, deleted: true });
    return 'snatch';
  };
}

describe('Ejercicio del catálogo (CAT-A8..A11)', () => {
  beforeEach(() => localStorage.clear());

  it('CAT-A11, MEJ-A2: badge «Recomendado» y observación, sin editar, eliminar ni «Genera dolor»', async () => {
    await setup(catalogSnatch([[60, '2026-12-01']], { observacion: 'Agarre en gancho' }));
    await title('Snatch');
    // USO-A14: el título ocupa el encabezado; los badges van con la base.
    const base = screen.getByRole('region', { name: 'RM base' });
    expect(within(base).getByText('Recomendado')).toHaveClass('bv-badge');
    expect(screen.queryByText('Del profe')).toBeNull();
    expect(screen.getByText('Agarre en gancho')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Editar ejercicio' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Eliminar ejercicio' })).toBeNull();
    expect(screen.queryByText('Genera dolor')).toBeNull();
  });

  it('un ejercicio propio no lleva el badge «Recomendado»', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.queryByText('Recomendado')).toBeNull();
  });

  it('CAT-A8, USO-A12: sin marcas, el texto y el formulario abierto; sin base, calculadora ni historial', async () => {
    await setup(catalogSnatch());
    await title('Snatch');
    const notice = screen.getByText('Todavía no registraste tu RM en este ejercicio.');
    // USO-A14: sin card de base, «Recomendado» va con el aviso.
    expect(notice.parentElement).toContainElement(screen.getByText('Recomendado'));
    const form = screen.getByRole('region', { name: 'Registrar RM' });
    // El foco lo pone un efecto, que con la máquina cargada llega después del título.
    await waitFor(() =>
      expect(within(form).getByRole('textbox', { name: 'RM (kg)' })).toHaveFocus(),
    );
    expect(screen.queryByRole('button', { name: 'Registrar RM' })).toBeNull();
    expect(screen.queryByRole('region', { name: /RM base/ })).toBeNull();
    expect(calculator()).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Historial' })).toBeNull();
  });

  it('USO-A12: «Cancelar» cierra el formulario y deja el botón', async () => {
    const { user } = await setup(catalogSnatch());
    await title('Snatch');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('textbox', { name: 'RM (kg)' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Registrar RM' })).toHaveFocus();
  });

  it('USO-A12: con marcas el formulario arranca cerrado', async () => {
    await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    expect(screen.queryByRole('textbox', { name: 'RM (kg)' })).toBeNull();
  });

  it('CAT-A8: en gimnásticos dice «tu marca» y «Registrar marca»', async () => {
    const { user } = await setup(catalogSnatch([], { gimnastico: true }));
    await title('Snatch');
    expect(
      screen.getByText('Todavía no registraste tu marca en este ejercicio.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Registrar marca' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('button', { name: 'Registrar marca' })).toBeInTheDocument();
  });

  it('CAT-A9: la primera marca aparece como base con la calculadora', async () => {
    const { user } = await setup(catalogSnatch());
    await title('Snatch');
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '70');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('70')).toBeInTheDocument();
    expect(calculator()).not.toBeNull();
    expect(screen.getByText('Guardado. Es tu primera marca.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Registrar nuevo RM' })).toBeInTheDocument();
  });

  it('CAT-A9: cada marca se edita en el lugar desde el historial', async () => {
    const { user, repo } = await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    await openHistory(user);
    await user.click(screen.getByRole('button', { name: 'Editar registro del 01/12/2026' }));
    const rm = screen.getByRole('textbox', { name: 'RM (kg)' });
    expect(rm).toHaveValue('60');
    await user.clear(rm);
    await user.type(rm, '65');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('65')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar registro del 01/12/2026' })).toHaveFocus();
    expect((await detail(repo, 'snatch'))?.entries[0]?.rmKg).toBe(65);
  });

  it('CAT-A10: se borra el único registro, sin el aviso de REG-A14, y vuelve a «Sin RM»', async () => {
    const { user, repo } = await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    await openHistory(user);
    expect(screen.queryByText('El único registro no se puede borrar')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 01/12/2026' }));
    const dialog = screen.getByRole('dialog', { name: '¿Borrar este registro?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borra el registro de 60\u00a0kg del 01/12/2026.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    expect(
      await screen.findByText('Todavía no registraste tu RM en este ejercicio.'),
    ).toBeInTheDocument();
    // El historial desapareció: el foco queda en la salida que sigue.
    expect(screen.getByRole('button', { name: 'Registrar RM' })).toHaveFocus();
    expect((await detail(repo, 'snatch'))?.entries).toEqual([]);
  });

  /** Snatch con un RM y tantas series. */
  const snatchWithSeries =
    (count: number) => async (repo: ExercisesRepository, backend: MemoryBackend) => {
      const id = await catalogSnatch([[60, '2026-12-01']])(repo, backend);
      const entryId = (await detail(repo, id))?.entries[0]?.id as string;
      for (let i = 0; i < count; i += 1) {
        await repo.addSerie(id, entryId, { reps: 5, kg: 40, date: '2026-12-02' });
      }
      return id;
    };

  it('SER-A8: la fila despliega las series y conserva editar y borrar; editar no las toca', async () => {
    const { user, repo } = await setup(snatchWithSeries(2));
    await title('Snatch');
    const history = within(await openHistory(user));
    await user.click(history.getByRole('button', { name: /2 series/ }));
    expect(history.getByRole('list', { name: 'Series del RM del 01/12/2026' })).toBeInTheDocument();

    await user.click(history.getByRole('button', { name: 'Editar registro del 01/12/2026' }));
    const rm = screen.getByRole('textbox', { name: 'RM (kg)' });
    await user.clear(rm);
    await user.type(rm, '65');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('65')).toBeInTheDocument();
    expect((await detail(repo, 'snatch'))?.entries[0]?.series).toHaveLength(2);
  });

  it.each([
    [1, 'Se borra el registro de 60\u00a0kg del 01/12/2026 y su serie.'],
    [3, 'Se borra el registro de 60\u00a0kg del 01/12/2026 y sus 3 series.'],
  ])('SER-A10: al borrar un RM con %i, la confirmación nombra sus series', async (count, text) => {
    const { user } = await setup(snatchWithSeries(count));
    await title('Snatch');
    await openHistory(user);
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 01/12/2026' }));
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(text);
  });

  it('en un ejercicio propio el historial del detalle no ofrece editar ni borrar', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await openHistory(user);
    expect(screen.queryByRole('button', { name: /Editar registro/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Borrar registro/ })).toBeNull();
  });
});

describe('Ejercicio eliminado por el profe (CAT-A14..A16)', () => {
  beforeEach(() => localStorage.clear());

  const orphan = () => catalogSnatch([[60, '2026-12-01']], { deleted: true });
  const notice = () => screen.getByRole('region', { name: 'El profe eliminó este ejercicio' });

  it('CAT-A14: aviso arriba con sus dos salidas; calculadora e historial siguen', async () => {
    await setup(orphan());
    await title('Snatch');
    const box = within(notice());
    expect(
      box.getByText(
        'Tus marcas siguen guardadas. Podés conservarlo como ejercicio tuyo o eliminarlo.',
      ),
    ).toBeInTheDocument();
    expect(box.getByRole('button', { name: 'Conservar' })).toBeInTheDocument();
    expect(box.getByRole('button', { name: 'Eliminar' })).toBeInTheDocument();
    expect(calculator()).not.toBeNull();
    expect(historyList()).toBeInTheDocument();
  });

  it('un ejercicio vigente del catálogo no muestra el aviso', async () => {
    await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    expect(screen.queryByText('El profe eliminó este ejercicio')).toBeNull();
  });

  it('CAT-A15: «Conservar» lo hace propio: sin aviso y con editar y eliminar', async () => {
    const { user, repo } = await setup(orphan());
    await title('Snatch');
    await user.click(within(notice()).getByRole('button', { name: 'Conservar' }));
    expect(await screen.findByRole('link', { name: 'Editar ejercicio' })).toBeInTheDocument();
    expect(screen.queryByText('El profe eliminó este ejercicio')).toBeNull();
    expect(screen.queryByText('Recomendado')).toBeNull();
    const kept = await detail(repo, 'snatch');
    expect(kept).toMatchObject({ source: 'own', orphaned: false, name: 'Snatch' });
    expect(kept?.entries).toHaveLength(1);
  });

  it('CAT-A16: «Eliminar» confirma con sus textos, borra las marcas y vuelve a la Home', async () => {
    const { user, repo } = await setup(orphan());
    await title('Snatch');
    await user.click(within(notice()).getByRole('button', { name: 'Eliminar' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Snatch»?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borran tus marcas de este ejercicio. No se puede deshacer.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await title('Home')).toBeInTheDocument();
    expect(await detail(repo, 'snatch')).toBeNull();
  });

  it('CAT-A16: cancelar no borra nada', async () => {
    const { user, repo } = await setup(orphan());
    await title('Snatch');
    await user.click(within(notice()).getByRole('button', { name: 'Eliminar' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect((await detail(repo, 'snatch'))?.entries).toHaveLength(1);
  });
});

describe('El profe en el detalle (CAT-A5, A6)', () => {
  beforeEach(() => localStorage.clear());

  // Id distinto de los 11 precargados: la precarga del profe no lo pisa.
  const catalogItem = async (_repo: ExercisesRepository, backend: MemoryBackend) => {
    backend.putCatalogItem({
      id: 'cat-snatch',
      name: 'Snatch',
      gimnastico: false,
      observacion: null,
      deleted: false,
    });
    return 'cat-snatch';
  };

  it('CAT-A5: edita y borra uno del catálogo desde el detalle, para todos', async () => {
    const { user, repo } = await setup(catalogItem, { admin: true });
    await title('Snatch');
    expect(await screen.findByRole('link', { name: 'Editar ejercicio' })).toHaveAttribute(
      'href',
      '/exercises/cat-snatch/edit',
    );
    await user.click(screen.getByRole('button', { name: 'Eliminar ejercicio' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Snatch» para todos?' });
    expect(dialog).toHaveAccessibleDescription(
      'Deja de aparecer para todos los atletas. Quien tenga marcas cargadas va a poder conservarlas.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await title('Home')).toBeInTheDocument();
    expect(await detail(repo, 'cat-snatch')).toBeNull();
  });

  it('CAT-A6: el profe registra y edita sus marcas como cualquier atleta', async () => {
    const { user, repo } = await setup(catalogItem, { admin: true });
    await title('Snatch');
    await screen.findByRole('link', { name: 'Editar ejercicio' });
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '75');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('75')).toBeInTheDocument();
    await openHistory(user);
    expect(
      screen.getByRole('button', { name: `Editar registro del ${formatDate(todayLocal())}` }),
    ).toBeInTheDocument();
    expect((await detail(repo, 'cat-snatch'))?.entries).toHaveLength(1);
  });

  it('un huérfano del profe se maneja como el de cualquiera: aviso y sin editar', async () => {
    await setup(
      async (repo, backend) => {
        await catalogItem(repo, backend);
        await repo.addEntry('cat-snatch', {
          rmKg: 60,
          reps: null,
          date: '2026-12-01',
          comment: null,
        });
        backend.putCatalogItem({
          id: 'cat-snatch',
          name: 'Snatch',
          gimnastico: false,
          observacion: null,
          deleted: true,
        });
        return 'cat-snatch';
      },
      { admin: true },
    );
    await title('Snatch');
    expect(await screen.findByText('El profe eliminó este ejercicio')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Editar ejercicio' })).toBeNull();
  });
});

describe('Estimación de RM en el detalle (spec 010)', () => {
  beforeEach(() => localStorage.clear());

  const estimate = () => screen.queryByRole('region', { name: 'Estimación de RM' });
  const toggle = () => screen.getByRole('button', { name: 'Estimación de RM' });
  const historyHeading = () => screen.getByRole('heading', { name: 'Historial' });

  async function estimateFor(user: ReturnType<typeof userEvent.setup>, kg: string, reps: string) {
    // EST-A4: siempre arranca cerrada.
    if (toggle().getAttribute('aria-expanded') === 'false') await user.click(toggle());
    await user.type(screen.getByLabelText('Peso levantado (kg)'), kg);
    await user.type(screen.getByLabelText('Repeticiones'), reps);
  }

  const registerButton = () => screen.getByRole('button', { name: 'Registrar nuevo RM' });

  it('EST-A1: en uno común va debajo de la calculadora y del registro, antes del historial, cerrada con RM', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    const section = estimate();
    expect(section).not.toBeNull();
    expect(calculator()?.compareDocumentPosition(registerButton())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(registerButton().compareDocumentPosition(section as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(section?.compareDocumentPosition(historyHeading())).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('EST-A1: sin marcas va debajo del aviso y del formulario, también cerrada', async () => {
    await setup(catalogSnatch());
    await title('Snatch');
    const notice = screen.getByText('Todavía no registraste tu RM en este ejercicio.');
    const form = screen.getByRole('region', { name: 'Registrar RM' });
    expect(notice.compareDocumentPosition(form)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(form.compareDocumentPosition(estimate() as Node)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('EST-A1: en gimnásticos no aparece', async () => {
    await setup(catalogSnatch([], { gimnastico: true }));
    await title('Snatch');
    expect(estimate()).toBeNull();
  });

  it('EST-A1: abierta, desaparece si el ejercicio pasa a gimnástico', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    await act(() => repo.updateMeta(id, { gimnastico: true, observacion: null, dolor: false }));
    expect(estimate()).toBeNull();
  });

  it('EST-A5: «Guardar como RM» abre el formulario precargado y Guardar crea el registro', async () => {
    const { user, repo } = await setup(catalogSnatch());
    await title('Snatch');
    await estimateFor(user, '100', '5');
    await user.click(screen.getByRole('button', { name: 'Guardar como RM' }));

    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('112,51');
    expect(screen.getByLabelText('Fecha')).toHaveValue(todayLocal());
    expect(screen.getByLabelText(/Comentario/)).toHaveValue('Estimado con 100 kg × 5 reps');
    expect((await detail(repo, 'snatch'))?.entries).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('112,51')).toBeInTheDocument();
    const [entry] = (await detail(repo, 'snatch'))?.entries ?? [];
    expect(entry).toMatchObject({ rmKg: 112.51, comment: 'Estimado con 100 kg × 5 reps' });
    // EST-A4: al registrar el primer RM la sección se cierra.
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('EST-A5: los valores precargados se editan y «Cancelar» no guarda nada', async () => {
    const { user, repo } = await setup(catalogSnatch());
    await title('Snatch');
    await estimateFor(user, '60', '10');
    await user.click(screen.getByRole('button', { name: 'Guardar como RM' }));
    const rm = screen.getByRole('textbox', { name: 'RM (kg)' });
    expect(rm).toHaveValue('80,02');
    await user.clear(rm);
    await user.type(rm, '80');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('textbox', { name: 'RM (kg)' })).not.toBeInTheDocument();
    expect((await detail(repo, 'snatch'))?.entries).toEqual([]);
  });

  it('EST-A5: con el formulario ya abierto, «Guardar como RM» lo vuelve a llenar', async () => {
    const { user } = await setup(catalogSnatch());
    await title('Snatch');
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('');
    await estimateFor(user, '100', '5');
    await user.click(screen.getByRole('button', { name: 'Guardar como RM' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('112,51');
  });

  it('EST-A7: sin conexión calcula y guarda igual', async () => {
    const { user, repo, backend } = await setup(catalogSnatch());
    await title('Snatch');
    backend.setOnline(false);
    await estimateFor(user, '100', '5');
    expect(screen.getByRole('status', { name: 'RM estimado' })).toHaveTextContent('112,51 kg');
    await user.click(screen.getByRole('button', { name: 'Guardar como RM' }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('112,51')).toBeInTheDocument();
    expect((await detail(repo, 'snatch'))?.entries[0]?.rmKg).toBe(112.51);
  });
});

describe('Gráfico de progreso en el detalle (spec 008)', () => {
  beforeEach(() => localStorage.clear());

  const progress = () => screen.queryByRole('figure', { name: /^Progreso/, hidden: true });

  it('GRA-A1: con 2 registros va en la sección del historial, arriba de la lista', async () => {
    await setup(
      catalogSnatch([
        [80, '2026-02-01'],
        [100, '2026-12-01'],
      ]),
    );
    await title('Snatch');
    const figure = progress();
    expect(figure).toHaveAttribute(
      'aria-label',
      'Progreso: de 80 kg el 01/02/2026 a 100 kg el 01/12/2026',
    );
    expect(historyList().closest('section')).toContainElement(figure);
    expect(figure?.compareDocumentPosition(historyList())).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it('GRA-A2: con un registro no hay gráfico', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(progress()).toBeNull();
  });

  it('se redibuja al sumar un registro', async () => {
    const { repo, id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await act(() => repo.addEntry(id, { rmKg: 80, reps: null, date: '2026-12-12', comment: null }));
    expect(
      await screen.findByRole('figure', { name: /^Progreso: de 72,5 kg/, hidden: true }),
    ).toBeInTheDocument();
  });
});

describe('Series en el detalle (spec 018)', () => {
  beforeEach(() => localStorage.clear());

  const section = () => screen.queryByRole('region', { name: /^Mis Series/ });
  const inSection = () => within(section() as HTMLElement);
  const toggle = () => inSection().getByRole('button', { name: /^Mis Series/ });
  const rows = () =>
    within(inSection().getByRole('list', { name: 'Series cargadas' }))
      .getAllByRole('listitem')
      .map((row) => row.querySelector('.bv-series__value')?.textContent?.replace('\u00a0', ' '));
  const serie = (reps: number, kg: number) => ({ reps, kg, date: '2026-12-22' });

  /** Un RM con sus series. */
  const withSeries =
    (...series: { reps: number; kg: number; date: string }[]) =>
    async (repo: ExercisesRepository) => {
      const id = await create(
        repo,
        common({ entry: { rmKg: 100, reps: null, date: '2026-12-10', comment: '' } }),
      );
      const entryId = (await detail(repo, id))?.entries[0]?.id as string;
      for (const input of series) await repo.addSerie(id, entryId, input);
      return id;
    };

  it('SER-A1: va debajo de la calculadora y de las notas, cerrada', async () => {
    await setup((repo) => create(repo, common({ observacion: 'Agarre ancho' })));
    await title('Clean & Jerk');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(calculator()?.compareDocumentPosition(section() as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(myNotes()?.compareDocumentPosition(section() as Node)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('SER-A1: también en uno del catálogo', async () => {
    await setup(catalogSnatch([[60, '2026-12-01']]));
    await title('Snatch');
    expect(section()).not.toBeNull();
  });

  it('SER-A1: en gimnásticos no aparece, pero las series no se borran: vuelven con el modo las series dejan de verse, no se borran', async () => {
    const { repo, id } = await setup(withSeries(serie(5, 80)));
    await title('Clean & Jerk');
    const meta = { observacion: null, dolor: false };
    await act(() => repo.updateMeta(id, { gimnastico: true, ...meta }));
    expect(section()).toBeNull();
    await act(() => repo.updateMeta(id, { gimnastico: false, ...meta }));
    expect(toggle()).toHaveAccessibleName('Mis Series · 1');
  });

  it('SER-A2: sin RM no se muestra; al guardar el primero, aparece', async () => {
    const { user } = await setup(catalogSnatch());
    await title('Snatch');
    expect(section()).toBeNull();
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '60');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('region', { name: 'Mis Series' })).toBeInTheDocument();
  });

  it('SER-A4, A5: agrega y borra en el RM vigente', async () => {
    const { user, repo, id } = await setup(withSeries(serie(5, 80)));
    await title('Clean & Jerk');
    await user.click(toggle());
    await user.type(inSection().getByLabelText('Repeticiones'), '3');
    await user.type(inSection().getByLabelText('Carga (kg)'), '90{Enter}');
    expect(rows()).toEqual(['3 × 90 kg', '5 × 80 kg']);

    await user.click(inSection().getByRole('button', { name: /Borrar serie de 5 × 80/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }));
    expect(rows()).toEqual(['3 × 90 kg']);
    expect((await detail(repo, id))?.entries[0]?.series).toMatchObject([
      { reps: 3, kg: 90, date: todayLocal() },
    ]);
  });

  it('SER-A7: un RM nuevo la deja vacía y lista; uno más viejo no cambia nada; borrarlo trae las de antes', async () => {
    const { user, repo, id } = await setup(withSeries(serie(5, 80), serie(3, 90)));
    await title('Clean & Jerk');
    await user.click(toggle());
    const add = (rmKg: number, date: string) =>
      act(() => repo.addEntry(id, { rmKg, reps: null, date, comment: null }));

    await add(90, '2026-01-01');
    expect(rows()).toHaveLength(2);

    const newest = await add(110, '2026-12-22');
    expect(toggle()).toHaveAccessibleName('Mis Series');
    expect(inSection().queryByRole('list')).toBeNull();
    expect(inSection().getByLabelText('Repeticiones')).toBeVisible();

    await act(() => repo.removeEntry(id, newest.value));
    expect(rows()).toEqual(['3 × 90 kg', '5 × 80 kg']);
  });

  it('SER-A12: del aviso al formulario precargado; al guardar ese RM, el aviso se va', async () => {
    const { user, repo, id } = await setup(withSeries(serie(5, 80), serie(2, 100)));
    await title('Clean & Jerk');
    const notice = () => screen.queryByText(/^Tu RM estimado subió/);
    expect(notice()).toBeVisible();
    await user.click(inSection().getByRole('button', { name: 'Guardar como RM' }));

    // No guarda nada solo: queda todo a la vista y editable.
    expect((await detail(repo, id))?.entries).toHaveLength(1);
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('102,86');
    expect(screen.getByLabelText('Fecha')).toHaveValue(todayLocal());
    expect(screen.getByLabelText('Comentario (opcional)')).toHaveValue(
      'Estimado con 100 kg × 2 reps',
    );
    expect(notice()).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await within(baseCard()).findByText('102,86')).toBeInTheDocument();
    expect(notice()).toBeNull();
    // SER-A7: las de antes quedaron con su RM.
    expect(toggle()).toHaveAccessibleName('Mis Series');
    const history = within(await openHistory(user));
    expect(history.getByRole('button', { name: /2 series/ })).toBeInTheDocument();
  });

  it('SER-A11: corregir el RM vigente conserva las series y recalcula el aviso', async () => {
    const { repo, id } = await setup(withSeries(serie(2, 100)));
    await title('Clean & Jerk');
    const entryId = (await detail(repo, id))?.entries[0]?.id as string;
    await act(() =>
      repo.updateEntry(id, entryId, { rmKg: 110, reps: null, date: '2026-12-10', comment: null }),
    );
    expect(toggle()).toHaveAccessibleName('Mis Series · 1');
    expect(screen.queryByText(/^Tu RM estimado subió/)).toBeNull();
  });
});

describe('Tutorial (spec 019)', () => {
  beforeEach(() => localStorage.clear());

  const info = () => screen.queryByRole('button', { name: 'Cómo funciona esta página' });
  const tour = () => screen.getByRole('dialog');

  /** Los títulos de los globos, tocando hasta el final. */
  async function titles(user: ReturnType<typeof userEvent.setup>) {
    await user.click(info() as HTMLElement);
    const seen: string[] = [];
    while (screen.queryByRole('dialog')) {
      seen.push(within(tour()).getByRole('heading').textContent ?? '');
      await user.click(tour());
    }
    return seen;
  }

  it('COM-A13: el ícono va último en el encabezado, y el tutorial no se abre solo', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    const actions = document.querySelector('.bv-header__actions') as HTMLElement;
    expect(within(actions).getAllByRole('button').at(-1)).toBe(info());
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(info() as HTMLElement);
    expect(tour()).toHaveAccessibleName('Tu RM base');
  });

  it('COM-A13: si el ejercicio no existe no hay nada que explicar', async () => {
    await setup(async () => 'no-existe');
    await title('Ejercicio');
    expect(info()).toBeNull();
  });

  it('COM-A16: en uno propio recorre todas sus partes en orden', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(await titles(user)).toEqual([
      'Tu RM base',
      'Cuánto cargar',
      'Elegí el porcentaje',
      'Otro porcentaje y redondeo',
      'Compartí tu marca',
      'Mis notas',
      'Mis Series',
      'Registrá tus marcas',
      'Estimación de RM',
      'Historial',
      'Editar o eliminar',
    ]);
  });

  it('COM-A16: en uno del catálogo sin marcas, solo lo que hay', async () => {
    const { user } = await setup(catalogSnatch([]));
    await title('Snatch');
    const seen = await titles(user);
    expect(seen).toContain('Registrá tus marcas');
    expect(seen).toContain('Estimación de RM');
    for (const absent of [
      'Tu RM base',
      'Compartí tu marca',
      'Cuánto cargar',
      'Historial',
      'Editar o eliminar',
    ])
      expect(seen).not.toContain(absent);
  });

  it('COM-A16: en gimnástico habla de repeticiones y no hay calculadora', async () => {
    const { user } = await setup((repo) =>
      create(
        repo,
        common({
          gimnastico: true,
          entry: { rmKg: null, reps: 12, date: '2026-12-10', comment: null },
        }),
      ),
    );
    await title('Clean & Jerk');
    expect(await titles(user)).toEqual([
      'Tu máximo de reps',
      'Compartí tu marca',
      'Registrá tus marcas',
      'Historial',
      'Editar o eliminar',
    ]);
  });
});
