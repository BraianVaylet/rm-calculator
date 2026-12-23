import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Navigate, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider, useSession } from '../app/session';
import type { CreateExerciseInput, ExerciseDetail, ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';
import { EditExercisePage } from './EditExercise';

const common = (overrides: Partial<CreateExerciseInput> = {}): CreateExerciseInput => ({
  name: 'Clean & Jerk',
  gimnastico: false,
  observacion: 'Codos altos',
  dolor: false,
  entry: { rmKg: 72.5, reps: null, date: '2026-12-10', comment: 'con cinturón' },
  ...overrides,
});

async function setup(
  prepare: (repo: ExercisesRepository, backend: MemoryBackend) => Promise<string>,
  {
    fakeTimers = false,
    admin = false,
    direct = false,
  }: { fakeTimers?: boolean; admin?: boolean; direct?: boolean } = {},
) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'ana', displayName: 'Ana' })),
  );
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  const repo = repositories.exercises('ana');
  if (admin) backend.setAdmin('ana');
  if (direct) {
    // El rol llega después que el ejercicio, como con señal mala.
    const isAdmin = backend.account.isAdmin;
    vi.spyOn(repositories.account, 'isAdmin').mockImplementation(
      (uid) => new Promise((resolve) => setTimeout(() => resolve(isAdmin(uid)), 50)),
    );
  }
  const id = await prepare(repo, backend);
  const editPath = `/exercises/${encodeURIComponent(id)}/edit`;
  const value = { ...repositories, exercises: () => repo };
  render(
    <RepositoriesProvider value={value}>
      <SessionProvider>
        <MemoryRouter initialEntries={[admin && !direct ? '/start' : editPath]}>
          <Routes>
            {/* El rol llega después del primer render: el profe entra cuando ya se sabe. */}
            <Route path="/start" element={<WhenAdmin to={editPath} />} />
            <Route path="/" element={<h1>Home</h1>} />
            <Route path="/exercises/:id" element={<h1>Detalle</h1>} />
            <Route path="/exercises/:id/edit" element={<EditExercisePage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  const user = fakeTimers
    ? userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    : userEvent.setup();
  return { user, repo, id, backend };
}

function WhenAdmin({ to }: { to: string }) {
  const { user } = useSession();
  return user?.isAdmin ? <Navigate to={to} replace /> : null;
}

const create = async (repo: ExercisesRepository, input: CreateExerciseInput = common()) =>
  (await repo.create(input)).value;

async function withTwo(repo: ExercisesRepository) {
  const id = await create(repo);
  await repo.addEntry(id, { rmKg: 100, reps: null, date: '2026-11-01', comment: '' });
  return id;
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

/** El título está siempre; los formularios, recién con el ejercicio cargado. */
const ready = () => screen.findByRole('textbox', { name: 'Nombre' });
const nameInput = () => screen.getByRole('textbox', { name: 'Nombre' });
const observacion = () => screen.getByRole('textbox', { name: 'Observación' });
const history = () => screen.getByRole('list', { name: /Historial de/ });

afterEach(() => vi.useRealTimers());

describe('Editar ejercicio (EJE-A12)', () => {
  it('link al detalle, título y formularios con los valores cargados', async () => {
    const { id } = await setup((repo) => create(repo));
    await ready();
    expect(screen.getByRole('link', { name: 'Volver al ejercicio' })).toHaveAttribute(
      'href',
      `/exercises/${id}`,
    );
    expect(nameInput()).toHaveValue('Clean & Jerk');
    expect(nameInput()).toHaveAttribute('maxlength', '60');
    expect(observacion()).toHaveValue('Codos altos');
    expect(observacion()).toHaveAttribute(
      'placeholder',
      'Ej: Mantener escápulas activas, cuidar la rodilla derecha…',
    );
    expect(screen.getByRole('checkbox', { name: /Ejercicio gimnástico/ })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: /Genera dolor/ })).not.toBeChecked();
  });

  it('mientras carga muestra el esqueleto', async () => {
    await setup(async (repo) => {
      const id = await create(repo);
      vi.spyOn(repo, 'watchDetail').mockImplementation(() => () => {});
      return id;
    });
    await screen.findByRole('link', { name: 'Volver al ejercicio' });
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
  });

  it('inexistente → estado vacío (EJE-A20)', async () => {
    await setup(async () => 'no-existe');
    expect(
      await screen.findByRole('heading', { name: 'No encontramos ese ejercicio' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Ir a mis ejercicios' })).toHaveAttribute('href', '/');
  });
});

describe('Nombre (EJE-A13)', () => {
  it('guarda y muestra «Guardado» durante 2 s', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { user, repo, id } = await setup((repo) => create(repo), { fakeTimers: true });
    await ready();
    await user.clear(nameInput());
    await user.type(nameInput(), 'Clean');
    const save = screen.getByRole('button', { name: 'Guardar nombre' });
    await user.click(save);
    expect(save).toHaveAccessibleName('Guardado');
    expect((await detail(repo, id))?.name).toBe('Clean');
    act(() => vi.advanceTimersByTime(2000));
    expect(save).toHaveAccessibleName('Guardar nombre');
  });

  it('nombre vacío → error bajo el campo, sin guardar', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    await user.clear(nameInput());
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    expect(nameInput()).toHaveAccessibleDescription('Ingresá un nombre');
    expect(nameInput()).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Guardar nombre' })).toBeInTheDocument();
    expect((await detail(repo, id))?.name).toBe('Clean & Jerk');
  });
});

describe('Observación y dolor (EJE-A14, A16)', () => {
  it('guarda modo, observación y dolor juntos, sin tocar los registros', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    await user.click(screen.getByRole('checkbox', { name: /Ejercicio gimnástico/ }));
    await user.clear(observacion());
    await user.type(observacion(), 'Rodilla derecha');
    await user.click(screen.getByRole('checkbox', { name: /Genera dolor/ }));
    const save = screen.getByRole('button', { name: 'Guardar observación' });
    await user.click(save);
    expect(save).toHaveAccessibleName('Guardado');
    const saved = await detail(repo, id);
    expect(saved).toMatchObject({ gimnastico: true, observacion: 'Rodilla derecha', dolor: true });
    expect(saved?.entries[0]).toMatchObject({ rmKg: 72.5, reps: null });
    // La vista ya lee en modo gimnástico.
    expect(screen.getByRole('heading', { name: 'Historial de marcas' })).toBeInTheDocument();
  });

  it('observación en blanco se guarda como sin observación', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    await user.clear(observacion());
    await user.type(observacion(), '   ');
    await user.click(screen.getByRole('button', { name: 'Guardar observación' }));
    expect(await screen.findByRole('button', { name: 'Guardado' })).toBeInTheDocument();
    expect((await detail(repo, id))?.observacion).toBeNull();
  });
});

describe('Cambios remotos (EJE-A15)', () => {
  it('un snapshot posterior no pisa lo que se está editando', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    await user.clear(nameInput());
    await user.type(nameInput(), 'Mío');
    await user.clear(observacion());
    await user.type(observacion(), 'Mía');
    await act(async () => {
      await repo.rename(id, 'Remoto');
      await repo.updateMeta(id, { gimnastico: false, observacion: 'Remota', dolor: true });
    });
    expect(nameInput()).toHaveValue('Mío');
    expect(observacion()).toHaveValue('Mía');
    expect(screen.getByRole('checkbox', { name: /Genera dolor/ })).not.toBeChecked();
  });
});

describe('Historial (REG-A11, A12)', () => {
  it('título por modo y acciones con la fecha', async () => {
    await setup(withTwo);
    await ready();
    expect(screen.getByRole('heading', { name: 'Historial de RMs' })).toBeInTheDocument();
    const items = within(history()).getAllByRole('listitem');
    expect(items).toHaveLength(2);
    expect(items[0]).toHaveTextContent('10/12/2026');
    expect(items[0]).toHaveTextContent('72,5 kg');
    expect(items[0]).toHaveTextContent('con cinturón');
    expect(
      within(items[0] as HTMLElement).getByRole('button', {
        name: 'Editar registro del 10/12/2026',
      }),
    ).toBeInTheDocument();
    expect(
      within(items[1] as HTMLElement).getByRole('button', {
        name: 'Borrar registro del 01/11/2026',
      }),
    ).toBeInTheDocument();
    expect(screen.queryByText('El único registro no se puede borrar')).not.toBeInTheDocument();
  });

  it('gimnástico: «Historial de marcas» con reps', async () => {
    await setup((repo) =>
      create(
        repo,
        common({
          gimnastico: true,
          entry: { rmKg: null, reps: 12, date: '2026-12-10', comment: '' },
        }),
      ),
    );
    await ready();
    expect(screen.getByRole('heading', { name: 'Historial de marcas' })).toBeInTheDocument();
    expect(history()).toHaveTextContent('12 reps');
    expect(screen.getByRole('button', { name: 'Agregar marca' })).toBeInTheDocument();
  });

  it('editar precarga sin separador de miles y guarda en el lugar', async () => {
    const { user, repo, id } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Editar registro del 01/11/2026' }));
    const form = screen.getByRole('region', { name: 'Editar registro del 01/11/2026' });
    const rm = within(form).getByRole('textbox', { name: 'RM (kg)' });
    expect(rm).toHaveValue('100');
    expect(rm).toHaveFocus();
    await user.clear(rm);
    await user.type(rm, '1000');
    await user.click(within(form).getByRole('button', { name: 'Guardar' }));
    expect(screen.queryByRole('region', { name: /Editar registro/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Editar registro del 01/11/2026' })).toHaveFocus();
    const entries = (await detail(repo, id))?.entries ?? [];
    expect(entries.map((e) => e.rmKg)).toEqual([72.5, 1000]);

    await user.click(screen.getByRole('button', { name: 'Editar registro del 01/11/2026' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('1000');
  });

  it('editar con coma decimal precarga «72,5»', async () => {
    const { user } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Editar registro del 10/12/2026' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('72,5');
    expect(screen.getByLabelText('Comentario (opcional)')).toHaveValue('con cinturón');
  });

  it('cancelar no guarda y devuelve el foco al lápiz', async () => {
    const { user, repo, id } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Editar registro del 10/12/2026' }));
    await user.clear(screen.getByRole('textbox', { name: 'RM (kg)' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '90');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('button', { name: 'Editar registro del 10/12/2026' })).toHaveFocus();
    expect((await detail(repo, id))?.entries[0]?.rmKg).toBe(72.5);
  });

  it('un error de validación queda bajo su campo', async () => {
    const { user, repo, id } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Editar registro del 10/12/2026' }));
    await user.clear(screen.getByRole('textbox', { name: 'RM (kg)' }));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByText('Ingresá un número mayor a 0')).toBeInTheDocument();
    expect((await detail(repo, id))?.entries[0]?.rmKg).toBe(72.5);
  });
});

describe('Borrar registro (REG-A13, A14)', () => {
  it('confirma con valor y fecha, y borra', async () => {
    const { user, repo, id } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 01/11/2026' }));
    const dialog = screen.getByRole('dialog', { name: '¿Borrar este registro?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borra el registro de 100\u00a0kg del 01/11/2026.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await detail(repo, id))?.entries).toHaveLength(1);
    expect(screen.getByRole('heading', { name: 'Historial de RMs' })).toHaveFocus();
  });

  it('SER-A10: con series, la confirmación las nombra', async () => {
    const { user } = await setup(async (repo) => {
      const id = await withTwo(repo);
      const old = (await detail(repo, id))?.entries[1]?.id as string;
      for (const reps of [5, 3, 2]) {
        await repo.addSerie(id, old, { reps, kg: 80, date: '2026-11-02' });
      }
      return id;
    });
    await ready();
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 01/11/2026' }));
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(
      'Se borra el registro de 100\u00a0kg del 01/11/2026 y sus 3 series.',
    );
  });

  it('cancelar no borra', async () => {
    const { user, repo, id } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 10/12/2026' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect((await detail(repo, id))?.entries).toHaveLength(2);
  });

  it('el único registro no se borra: avisa sin llamar al repositorio', async () => {
    const { user, repo } = await setup(async (repo) => {
      const id = await create(repo);
      vi.spyOn(repo, 'removeEntry');
      return id;
    });
    await ready();
    expect(screen.getByText('El único registro no se puede borrar')).toBeInTheDocument();
    const trash = screen.getByRole('button', { name: 'Borrar registro del 10/12/2026' });
    expect(trash).toHaveAttribute('aria-disabled', 'true');
    await user.click(trash);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Es el único registro del ejercicio. Si querés sacarlo, eliminá el ejercicio completo.',
    );
    expect(repo.removeEntry).not.toHaveBeenCalled();
  });
});

describe('Aviso del único registro', () => {
  it('se va al abrir un formulario', async () => {
    const { user } = await setup((repo) => create(repo));
    await ready();
    await user.click(screen.getByRole('button', { name: 'Borrar registro del 10/12/2026' }));
    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Agregar RM' }));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Agregar registro (REG-A15)', () => {
  it('«Agregar RM» abre el formulario y agrega', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    await user.click(screen.getByRole('button', { name: 'Agregar RM' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '80');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(screen.getByRole('button', { name: 'Agregar RM' })).toHaveFocus();
    expect((await detail(repo, id))?.entries.map((e) => e.rmKg)).toContain(80);
    expect(within(history()).getAllByRole('listitem')).toHaveLength(2);
  });

  it('un solo formulario abierto a la vez', async () => {
    const { user } = await setup(withTwo);
    await ready();
    await user.click(screen.getByRole('button', { name: 'Agregar RM' }));
    await user.click(screen.getByRole('button', { name: 'Editar registro del 10/12/2026' }));
    expect(screen.getAllByRole('textbox', { name: 'RM (kg)' })).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Agregar RM' })).toBeInTheDocument();
  });
});

describe('Eliminar ejercicio (EJE-A17, A18)', () => {
  it('entre el borrado y la navegación no muestra «No encontramos»', async () => {
    let finish = () => {};
    const { user } = await setup(async (repo) => {
      const id = await create(repo);
      const original = repo.remove.bind(repo);
      vi.spyOn(repo, 'remove').mockImplementation(async (target) => {
        const result = await original(target);
        await new Promise<void>((resolve) => {
          finish = resolve;
        });
        return result;
      });
      return id;
    });
    await ready();
    const zone = screen.getByRole('region', { name: 'Eliminar ejercicio' });
    await user.click(within(zone).getByRole('button', { name: 'Eliminar ejercicio' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Eliminar' }));
    expect(screen.queryByText('No encontramos ese ejercicio')).not.toBeInTheDocument();
    act(() => finish());
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
  });

  it('zona de peligro con su texto; confirmar borra y vuelve a la Home', async () => {
    const { user, repo, id } = await setup((repo) => create(repo));
    await ready();
    const zone = screen.getByRole('region', { name: 'Eliminar ejercicio' });
    expect(zone).toHaveTextContent(
      'Se borra «Clean & Jerk» con todo su historial. No se puede deshacer.',
    );
    await user.click(within(zone).getByRole('button', { name: 'Eliminar ejercicio' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Clean & Jerk»?' });
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(await detail(repo, id)).toBeNull();
  });
});

describe('Ejercicio del catálogo (CAT-A11)', () => {
  const snatch = { id: 'snatch', name: 'Snatch', gimnastico: false, observacion: null };

  it('CAT-A11: entrar a editar uno del catálogo lleva al detalle', async () => {
    await setup(async (_repo, backend) => {
      backend.putCatalogItem({ ...snatch, deleted: false });
      return 'snatch';
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Detalle' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Editar ejercicio' })).toBeNull();
  });

  it('CAT-A11: también uno borrado por el profe con marcas (huérfano)', async () => {
    await setup(async (repo, backend) => {
      backend.putCatalogItem({ ...snatch, deleted: false });
      await repo.addEntry('snatch', { rmKg: 60, reps: null, date: '2026-12-01', comment: null });
      backend.putCatalogItem({ ...snatch, deleted: true });
      return 'snatch';
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Detalle' })).toBeInTheDocument();
  });
});

describe('El profe edita el catálogo (CAT-A4, A5)', () => {
  // Id distinto de los 11 precargados: la precarga del profe no lo pisa.
  const snatch = { id: 'cat-snatch', name: 'Snatch', gimnastico: false, observacion: null };
  const catalogItem = async (_repo: ExercisesRepository, backend: MemoryBackend) => {
    backend.putCatalogItem({ ...snatch, deleted: false });
    return 'cat-snatch';
  };
  const editTitle = () => screen.findByRole('textbox', { name: 'Nombre' });

  it('CAT-A4: renombra en el catálogo', async () => {
    const { user, repo } = await setup(catalogItem, { admin: true });
    await editTitle();
    const name = screen.getByLabelText('Nombre');
    expect(name).toHaveValue('Snatch');
    await user.clear(name);
    await user.type(name, 'Power snatch');
    await user.click(screen.getByRole('button', { name: 'Guardar nombre' }));
    expect(await screen.findByText('Guardado')).toBeInTheDocument();
    expect(await detail(repo, 'cat-snatch')).toMatchObject({
      name: 'Power snatch',
      source: 'catalog',
    });
  });

  it('CAT-A4: modo y observación sin «Genera dolor», guardados en el catálogo', async () => {
    const { user, repo } = await setup(catalogItem, { admin: true });
    await editTitle();
    expect(screen.queryByRole('checkbox', { name: 'Genera dolor' })).toBeNull();
    await user.click(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' }));
    await user.type(screen.getByLabelText('Observación'), 'Agarre en gancho');
    await user.click(screen.getByRole('button', { name: 'Guardar observación' }));
    expect(await screen.findByText('Guardado')).toBeInTheDocument();
    expect(await detail(repo, 'cat-snatch')).toMatchObject({
      gimnastico: true,
      observacion: 'Agarre en gancho',
    });
  });

  it('las marcas del profe no se editan acá: viven en el detalle', async () => {
    await setup(catalogItem, { admin: true });
    await editTitle();
    expect(screen.queryByRole('heading', { name: /^Historial/ })).toBeNull();
  });

  it('CAT-A5: la zona de peligro explica y la confirmación borra para todos', async () => {
    const { user, repo } = await setup(catalogItem, { admin: true });
    await editTitle();
    const zone = screen.getByRole('region', { name: 'Eliminar ejercicio' });
    expect(zone).toHaveTextContent(
      'Deja de aparecer para todos los atletas. Quien tenga marcas cargadas va a poder conservarlas.',
    );
    await user.click(within(zone).getByRole('button', { name: 'Eliminar ejercicio' }));
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Snatch» para todos?' });
    expect(dialog).toHaveAccessibleDescription(
      'Deja de aparecer para todos los atletas. Quien tenga marcas cargadas va a poder conservarlas.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Eliminar' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Home' })).toBeInTheDocument();
    expect(await detail(repo, 'cat-snatch')).toBeNull();
  });

  it('el profe que entra directo por URL espera su rol y no termina en el detalle', async () => {
    await setup(catalogItem, { admin: true, direct: true });
    expect(await editTitle()).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1, name: 'Detalle' })).toBeNull();
  });

  it('un huérfano del propio profe no se edita: lleva al detalle', async () => {
    await setup(
      async (repo, backend) => {
        backend.putCatalogItem({ ...snatch, deleted: false });
        await repo.addEntry('cat-snatch', {
          rmKg: 60,
          reps: null,
          date: '2026-12-01',
          comment: null,
        });
        backend.putCatalogItem({ ...snatch, deleted: true });
        return 'cat-snatch';
      },
      { admin: true },
    );
    expect(await screen.findByRole('heading', { level: 1, name: 'Detalle' })).toBeInTheDocument();
  });
});
