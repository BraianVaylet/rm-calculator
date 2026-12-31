import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useParams } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { SessionProvider } from '../app/session';
import type { ExerciseDetail, ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { todayLocal } from '../domain/format';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { NewExercise } from './NewExercise';

function DetailProbe() {
  const { id } = useParams();
  return (
    <>
      <p>Detalle {id}</p>
      <output data-testid="state">{JSON.stringify(useLocation().state)}</output>
    </>
  );
}

function LocationProbe() {
  return <p data-testid="location">{useLocation().pathname}</p>;
}

/**
 * Alta con sesión y cuenta ya precargada. Con `stay`, la pantalla no se
 * desmonta al navegar (sin rutas): sirve para tocar «Guardar» otra vez después
 * de crear, como pasaría antes de que React Router cambie de pantalla.
 */
async function setup({ stay = false, admin = false }: { stay?: boolean; admin?: boolean } = {}) {
  const { repositories, backend } = fakeRepositories(
    new FakeAuthService(makeUser({ uid: 'ana', displayName: 'Ana' })),
  );
  await backend.account.ensureSeeded('ana', 'Ana', '2026-12-01');
  if (admin) backend.setAdmin('ana');
  const repo = repositories.exercises('ana');
  const createSpy = vi.spyOn(repo, 'create');
  const catalogSpy = vi.spyOn(repositories.catalog, 'create');
  const value = { ...repositories, exercises: () => repo };
  render(
    <RepositoriesProvider value={value}>
      <SessionProvider>
        <MemoryRouter initialEntries={['/exercises/new']}>
          {stay ? (
            <>
              <NewExercise />
              <LocationProbe />
            </>
          ) : (
            <Routes>
              <Route path="/exercises/new" element={<NewExercise />} />
              <Route path="/exercises/:id" element={<DetailProbe />} />
            </Routes>
          )}
        </MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  await screen.findByRole('heading', { level: 1, name: 'Nuevo ejercicio' });
  // El rol llega después del primer render (sesión, DATA-11).
  if (admin) await screen.findByText(CATALOG_HINT);
  return { user: userEvent.setup(), backend, repo, createSpy, catalogSpy };
}

const save = () => screen.getByRole('button', { name: 'Guardar ejercicio' });
const CATALOG_HINT = 'Lo ven todos los atletas de la app.';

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

describe('Nuevo ejercicio (EJE-A9)', () => {
  it('muestra los campos y textos literales, con foco en el nombre', async () => {
    await setup();
    expect(screen.getByRole('link', { name: 'Volver a Ejercicios' })).toHaveAttribute('href', '/');
    const name = screen.getByLabelText('Nombre');
    expect(name).toHaveFocus();
    expect(name).toHaveAttribute('placeholder', 'Ej: Clean, Back squat, Muscle-up…');
    expect(name).toHaveAttribute('maxlength', '60');
    const gimnastico = screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' });
    expect(gimnastico).toHaveAccessibleDescription(
      'Sin cálculo de cargas. Registra el máximo de repeticiones (opcional).',
    );
    expect(screen.getByLabelText('RM (kg)')).toBeVisible();
    expect(screen.getByLabelText('Fecha')).toHaveValue(todayLocal());
    expect(screen.getByLabelText('Comentario (opcional)')).toBeVisible();
    expect(screen.getByLabelText('Observación (opcional)')).toHaveAttribute('maxlength', '500');
    expect(screen.getByRole('checkbox', { name: 'Genera dolor' })).toHaveAccessibleDescription(
      '(lesión o molestia)',
    );
    expect(save()).toHaveAttribute('type', 'submit');
  });

  it('Enter en el nombre pasa al RM sin guardar', async () => {
    const { user, createSpy } = await setup();
    await user.type(screen.getByLabelText('Nombre'), 'Clean{Enter}');
    expect(screen.getByLabelText('RM (kg)')).toHaveFocus();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('la casilla gimnástico cambia el RM por las repeticiones', async () => {
    const { user } = await setup();
    await user.click(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' }));
    expect(screen.queryByLabelText('RM (kg)')).toBeNull();
    expect(screen.getByLabelText('Máximo de repeticiones (opcional)')).toBeVisible();
  });
});

describe('Nuevo ejercicio (EJE-A10)', () => {
  it('nombre y RM vacíos muestran los dos errores juntos y enfocan el primero', async () => {
    const { user, createSpy } = await setup();
    await user.click(save());
    expect(await screen.findByText('Ingresá un nombre')).toBeVisible();
    expect(screen.getByLabelText('RM (kg)')).toHaveAccessibleDescription(
      'Ingresá un número mayor a 0',
    );
    expect(screen.getByLabelText('Nombre')).toHaveFocus();
    expect(createSpy).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('heading', { level: 1, name: 'Nuevo ejercicio' })).toBeVisible();
  });

  it('RM fuera de rango → «Valor fuera de rango» bajo el RM', async () => {
    const { user } = await setup();
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.type(screen.getByLabelText('RM (kg)'), '1001');
    await user.click(save());
    expect(screen.getByLabelText('RM (kg)')).toHaveAccessibleDescription('Valor fuera de rango');
  });

  it('gimnástico con reps no enteras pide un entero', async () => {
    const { user } = await setup();
    await user.type(screen.getByLabelText('Nombre'), 'Muscle-up');
    await user.click(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' }));
    await user.type(screen.getByLabelText('Máximo de repeticiones (opcional)'), '2,5');
    await user.click(save());
    expect(screen.getByLabelText('Máximo de repeticiones (opcional)')).toHaveAccessibleDescription(
      'Ingresá un número entero mayor a 0',
    );
  });
});

describe('Nuevo ejercicio (EJE-A11)', () => {
  it('guarda todo y navega al detalle del ejercicio nuevo', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText('Nombre'), '  Front Squat ');
    await user.type(screen.getByLabelText('RM (kg)'), '72,5');
    await user.type(screen.getByLabelText('Comentario (opcional)'), 'con cinturón');
    await user.type(screen.getByLabelText('Observación (opcional)'), 'codos altos');
    await user.click(screen.getByRole('checkbox', { name: 'Genera dolor' }));
    await user.click(save());

    const probe = await screen.findByText(/^Detalle /);
    // COM-A5: el detalle ofrece compartir esta primera marca.
    expect(screen.getByTestId('state')).toHaveTextContent('{"created":true}');
    const id = probe.textContent?.replace('Detalle ', '') ?? '';
    expect(await detail(repo, id)).toMatchObject({
      name: 'Front Squat',
      gimnastico: false,
      observacion: 'codos altos',
      dolor: true,
      entries: [{ rmKg: 72.5, reps: null, date: todayLocal(), comment: 'con cinturón' }],
    });
  });

  it('gimnástico sin reps se crea igual (reps opcionales)', async () => {
    const { user, repo } = await setup();
    await user.type(screen.getByLabelText('Nombre'), 'Muscle-up');
    await user.click(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' }));
    await user.click(save());
    const probe = await screen.findByText(/^Detalle /);
    const created = await detail(repo, probe.textContent?.replace('Detalle ', '') ?? '');
    expect(created).toMatchObject({ gimnastico: true, entries: [{ rmKg: null, reps: null }] });
  });

  it('sin señal navega igual, sin esperar la confirmación del servidor', async () => {
    const { user, backend } = await setup();
    backend.setOnline(false);
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.type(screen.getByLabelText('RM (kg)'), '80');
    await user.click(save());
    expect(await screen.findByText(/^Detalle /)).toBeVisible();
    expect(backend.pendingCount).toBe(1);
  });

  it('doble toque en «Guardar ejercicio» crea uno solo', async () => {
    const { user, createSpy } = await setup();
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.type(screen.getByLabelText('RM (kg)'), '80');
    await user.dblClick(save());
    await screen.findByText(/^Detalle /);
    expect(createSpy).toHaveBeenCalledTimes(1);
  });

  it('tras crear, otro toque antes de que cambie la pantalla no crea un segundo', async () => {
    const { user, createSpy } = await setup({ stay: true });
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.type(screen.getByLabelText('RM (kg)'), '80');
    await user.click(save());
    await vi.waitFor(() =>
      expect(screen.getByTestId('location')).toHaveTextContent(/^\/exercises\/(?!new)/),
    );
    await user.click(save());
    expect(createSpy).toHaveBeenCalledTimes(1);
  });
});

describe('Nuevo ejercicio del profe (CAT-A3, A1)', () => {
  it('CAT-A3: avisa que lo ven todos; sin campos de registro ni «Genera dolor»', async () => {
    await setup({ admin: true });
    expect(screen.getByText(CATALOG_HINT)).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveAttribute('maxlength', '60');
    expect(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' })).toBeVisible();
    expect(screen.getByLabelText('Observación (opcional)')).toHaveAttribute('maxlength', '500');
    expect(screen.queryByLabelText('RM (kg)')).toBeNull();
    expect(screen.queryByLabelText('Fecha')).toBeNull();
    expect(screen.queryByLabelText('Comentario (opcional)')).toBeNull();
    expect(screen.queryByRole('checkbox', { name: 'Genera dolor' })).toBeNull();
    expect(save()).toBeVisible();
  });

  it('CAT-A3: guarda en el catálogo y navega al detalle', async () => {
    const { user, createSpy, catalogSpy } = await setup({ admin: true });
    await user.type(screen.getByLabelText('Nombre'), ' Muscle-up ');
    await user.click(screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' }));
    await user.type(screen.getByLabelText('Observación (opcional)'), 'Kipping permitido');
    await user.click(save());
    expect(await screen.findByText(/^Detalle /)).toBeVisible();
    expect(catalogSpy).toHaveBeenCalledWith({
      name: ' Muscle-up ',
      gimnastico: true,
      observacion: 'Kipping permitido',
    });
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('CAT-A3: sin señal navega igual, sin esperar al servidor', async () => {
    const { user, backend } = await setup({ admin: true });
    backend.setOnline(false);
    await user.type(screen.getByLabelText('Nombre'), 'Muscle-up');
    await user.click(save());
    expect(await screen.findByText(/^Detalle /)).toBeVisible();
    expect(backend.pendingCount).toBe(1);
  });

  it('CAT-A3: sin nombre muestra el error y no navega', async () => {
    const { user } = await setup({ admin: true });
    await user.click(save());
    expect(await screen.findByText('Ingresá un nombre')).toBeVisible();
    expect(screen.getByLabelText('Nombre')).toHaveFocus();
    expect(screen.getByRole('heading', { level: 1, name: 'Nuevo ejercicio' })).toBeVisible();
  });

  it('MEJ-A5: la casilla «Ejercicio público» arranca marcada, con su ayuda', async () => {
    await setup({ admin: true });
    const check = screen.getByRole('checkbox', { name: /Ejercicio público/ });
    expect(check).toBeChecked();
    expect(check).toHaveAccessibleName(expect.stringContaining('Ejercicio público'));
    expect(screen.getAllByText(CATALOG_HINT)).toHaveLength(1);
  });

  it('MEJ-A5: desmarcada pide la primera marca y crea un ejercicio propio del profe', async () => {
    const { user, repo, createSpy, catalogSpy } = await setup({ admin: true });
    await user.type(screen.getByLabelText('Nombre'), 'Zercher squat');
    await user.click(screen.getByRole('checkbox', { name: /Ejercicio público/ }));
    // El nombre tipeado no se pierde al cambiar de formulario.
    expect(screen.getByLabelText('Nombre')).toHaveValue('Zercher squat');
    expect(screen.getByRole('checkbox', { name: 'Genera dolor' })).toBeVisible();
    await user.type(screen.getByLabelText('RM (kg)'), '90');
    await user.click(save());

    const probe = await screen.findByText(/^Detalle /);
    const id = probe.textContent?.replace('Detalle ', '') ?? '';
    expect(catalogSpy).not.toHaveBeenCalled();
    expect(createSpy).toHaveBeenCalledOnce();
    expect(await detail(repo, id)).toMatchObject({
      name: 'Zercher squat',
      source: 'own',
      entries: [{ rmKg: 90, date: todayLocal() }],
    });
  });

  it('MEJ-A5: desmarcada y vuelta a marcar, guarda en el catálogo sin pedir marca', async () => {
    const { user, createSpy, catalogSpy } = await setup({ admin: true });
    const check = screen.getByRole('checkbox', { name: /Ejercicio público/ });
    await user.click(check);
    expect(screen.getByLabelText('RM (kg)')).toBeVisible();
    await user.click(check);
    expect(screen.queryByLabelText('RM (kg)')).toBeNull();
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.click(save());
    await screen.findByText(/^Detalle /);
    expect(catalogSpy).toHaveBeenCalledOnce();
    expect(createSpy).not.toHaveBeenCalled();
  });

  it('MEJ-A5: un atleta no ve la casilla «Ejercicio público»', async () => {
    await setup();
    expect(screen.queryByRole('checkbox', { name: /Ejercicio público/ })).toBeNull();
  });

  it('CAT-A1: un atleta no ve la variante del profe', async () => {
    const { user, catalogSpy } = await setup();
    expect(screen.queryByText(CATALOG_HINT)).toBeNull();
    await user.type(screen.getByLabelText('Nombre'), 'Clean');
    await user.type(screen.getByLabelText('RM (kg)'), '80');
    await user.click(save());
    await screen.findByText(/^Detalle /);
    expect(catalogSpy).not.toHaveBeenCalled();
  });
});
