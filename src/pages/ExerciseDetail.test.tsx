import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import type { CreateExerciseInput, ExerciseDetail, ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { formatDate, todayLocal } from '../domain/format';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { ExerciseDetailPage } from './ExerciseDetail';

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
async function setup(prepare: (repo: ExercisesRepository) => Promise<string>) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'ana', displayName: 'Ana' })),
  );
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  const repo = repositories.exercises('ana');
  const id = await prepare(repo);
  const value = { ...repositories, exercises: () => repo };
  render(
    <RepositoriesProvider value={value}>
      <SessionProvider>
        <MemoryRouter initialEntries={[`/exercises/${encodeURIComponent(id)}`]}>
          <Routes>
            <Route path="/" element={<h1>Home</h1>} />
            <Route path="/exercises/:id" element={<ExerciseDetailPage />} />
          </Routes>
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { user: userEvent.setup(), repo, id };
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

describe('Detalle de ejercicio (EJE-A19)', () => {
  beforeEach(() => localStorage.clear());

  it('muestra link, acciones, título y la base vigente', async () => {
    const { id } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.getByRole('link', { name: 'Ejercicios' })).toHaveAttribute('href', '/');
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
    expect(card.getByText('con cinturón')).toBeInTheDocument();
    // CAL-A1, A6: en comunes, la calculadora arranca sobre la base.
    expect(calculator()).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 72,5 kg: 57,5 kg, carga nivel 3');
  });

  it('muestra la observación y la caja de dolor', async () => {
    await setup((repo) => create(repo, common({ observacion: 'Agarre ancho', dolor: true })));
    await title('Clean & Jerk');
    expect(screen.getByText('Agarre ancho')).toBeInTheDocument();
    expect(screen.getByText('Genera dolor')).toBeInTheDocument();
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
    await screen.findByRole('link', { name: 'Ejercicios' });
    expect(document.querySelector('[aria-busy="true"]')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { level: 1 })).not.toBeInTheDocument();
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

describe('Técnica (EJE-A21)', () => {
  it('con imagen: el botón abre el modal con título y alt', async () => {
    const { user } = await setup((repo) => create(repo, common({ name: 'Back SQ' })));
    await title('Back SQ');
    await user.click(screen.getByRole('button', { name: 'Ver técnica del ejercicio' }));
    const modal = screen.getByRole('dialog', { name: 'Técnica · Back SQ' });
    const img = within(modal).getByRole('img', { name: 'Demostración de Back SQ' });
    expect(img).toHaveAttribute('src', expect.stringMatching(/back-sq\.webp/));
    expect(img).toHaveAttribute('loading', 'lazy');
    await user.click(within(modal).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sin imagen no ofrece el botón', async () => {
    await setup((repo) => create(repo));
    await title('Clean & Jerk');
    expect(screen.queryByRole('button', { name: 'Ver técnica del ejercicio' })).toBeNull();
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

describe('Historial y base (REG-A9, CAL-A8)', () => {
  async function withHistory(repo: ExercisesRepository) {
    const id = await create(repo);
    await repo.addEntry(id, { rmKg: 100, reps: null, date: '2026-11-01', comment: 'viejo' });
    return id;
  }

  it('lista los registros con el vigente marcado y elegido', async () => {
    await setup(withHistory);
    await title('Clean & Jerk');
    expect(screen.getByRole('heading', { name: 'Historial' })).toBeInTheDocument();
    expect(screen.getByText('Tocá uno para usarlo de base')).toBeInTheDocument();
    const rows = within(screen.getByRole('list', { name: 'Historial' })).getAllByRole('button');
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(formatDate('2026-12-10'));
    expect(rows[0]).toHaveTextContent('Vigente');
    expect(rows[0]).toHaveAttribute('aria-pressed', 'true');
    expect(rows[1]).toHaveAttribute('aria-pressed', 'false');
  });

  it('tocar uno viejo lo hace base: badge «Histórico» y recalcula', async () => {
    const { user } = await setup(withHistory);
    await title('Clean & Jerk');
    const rows = within(screen.getByRole('list', { name: 'Historial' })).getAllByRole('button');
    await user.click(rows[1] as HTMLElement);
    expect(rows[1]).toHaveAttribute('aria-pressed', 'true');
    expect(rows[0]).toHaveAttribute('aria-pressed', 'false');
    const card = within(baseCard());
    expect(card.getByText('Histórico')).toBeInTheDocument();
    expect(card.getByText('100')).toBeInTheDocument();
    expect(card.getByText('viejo')).toBeInTheDocument();
    expect(dial()).toHaveAccessibleName('80 % de 100 kg: 80 kg, carga nivel 3');
  });
});

describe('Registrar nueva marca (REG-A10)', () => {
  it('guardar crea el registro, lo hace base y cierra el formulario vacío', async () => {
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
    expect(dial()).toHaveAccessibleName('80 % de 80 kg: 65 kg, carga nivel 3');
    expect((await detail(repo, id))?.entries).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    expect(screen.getByRole('textbox', { name: 'RM (kg)' })).toHaveValue('');
  });

  it('una marca con fecha vieja queda como base aunque no sea la vigente', async () => {
    const { user } = await setup((repo) => create(repo));
    await title('Clean & Jerk');
    await user.click(screen.getByRole('button', { name: 'Registrar nuevo RM' }));
    await user.type(screen.getByRole('textbox', { name: 'RM (kg)' }), '60');
    const date = screen.getByLabelText('Fecha');
    await user.clear(date);
    await user.type(date, '2026-01-01');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    const card = within(baseCard());
    expect(await card.findByText('60')).toBeInTheDocument();
    expect(card.getByText('Histórico')).toBeInTheDocument();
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
