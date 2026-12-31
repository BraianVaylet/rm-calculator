import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SessionProvider } from '../app/session';
import type { ExercisesRepository } from '../data/ports';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { AppError } from '../domain/errors';
import { installPrompt } from '../lib/pwaInstall';
import { pressEscape } from '../test/dialog';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { Home } from './Home';

type ListOverride = ExercisesRepository['watchList'];

// Home con sesión iniciada sobre el backend en memoria. Con `profile` la cuenta
// ya existe (sin perfil, la sesión la crea; desde DATA-11 sin ejercicios) y arranca
// con `names` como únicos ejercicios. `watchList` se puede reemplazar para congelar
// la carga o simular un error.
async function renderHome({
  displayName = 'Ana Pérez',
  profile = true,
  names = [],
  catalog = [],
  watchList,
  admin = false,
  catalogFirst = false,
}: {
  displayName?: string;
  profile?: boolean;
  names?: (string | [string, number])[];
  /** Ítems del catálogo del profe (comunes, sin observación). */
  catalog?: { id: string; name: string; deleted?: boolean }[];
  watchList?: ListOverride;
  /** La cuenta es la del profe (`admins/{uid}`). */
  admin?: boolean;
  /** El catálogo ya existía cuando se creó la cuenta. */
  catalogFirst?: boolean;
} = {}) {
  const user = makeUser({ uid: 'ana', displayName });
  const { repositories, backend } = fakeRepositories(new FakeAuthService(user));
  const repo = backend.exercisesFor('ana');
  if (admin) backend.setAdmin('ana');
  const seedCatalog = () => {
    for (const { id, name, deleted = false } of catalog) {
      backend.putCatalogItem({ id, name, gimnastico: false, observacion: null, deleted });
    }
  };
  if (catalogFirst) seedCatalog();
  if (profile) {
    await backend.account.ensureSeeded('ana', 'Anita', '2026-12-01');
  }
  if (!catalogFirst) seedCatalog();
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

  it('MEJ-A1: la cuenta del profe ve el tag «ADMINISTRADOR» en la línea del saludo', async () => {
    await renderHome({ admin: true });
    const tag = await screen.findByText('ADMINISTRADOR');
    expect(tag).toHaveClass('bv-badge');
    expect(tag).toHaveAttribute('data-tone', 'selected');
    // Misma línea que el saludo: comparten el contenedor.
    expect(tag.parentElement).toBe(screen.getByText('Hola, Anita').parentElement);
  });

  it('MEJ-A1: un atleta no ve el tag «ADMINISTRADOR»', async () => {
    await renderHome();
    await screen.findByText('Hola, Anita');
    expect(screen.queryByText('ADMINISTRADOR')).toBeNull();
  });

  it('EJE-A3: sin perfil todavía, saluda con el alias provisorio', async () => {
    await renderHome({ profile: false, displayName: 'Ana Pérez', watchList: never });
    expect(await screen.findByText('Hola, Ana Pérez')).toBeVisible();
  });

  it('EJE-A6: mientras carga muestra 3 skeletons, sin buscador ni estado vacío', async () => {
    const { container } = await renderHome({ watchList: never });
    await screen.findByRole('heading', { level: 1, name: 'Tus ejercicios' });
    expect(container.querySelectorAll('.bv-skeleton')).toHaveLength(3);
    expect(screen.queryByRole('searchbox')).toBeNull();
    expect(screen.queryByText('Todavía no cargaste ejercicios')).toBeNull();
    // USO-A16: crear no depende de la lista.
    expect(screen.getByRole('link', { name: 'Nuevo ejercicio' })).toBeVisible();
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
              source: 'own',
              orphaned: false,
              addedAt: null,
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

  it('EJE-A7, USO-A16: sin ejercicios, el estado vacío conserva su botón con texto', async () => {
    await renderHome();
    const title = await screen.findByRole('heading', { name: 'Todavía no cargaste ejercicios' });
    expect(title).toBeVisible();
    expect(screen.getByText('Registrá tu primer RM para empezar a calcular cargas.')).toBeVisible();
    const button = screen.getByText('Nuevo ejercicio');
    expect(button).toHaveClass('bv-button');
    expect(button).toHaveAttribute('href', '/exercises/new');
  });

  it('EJE-A4: lista en orden alfabético sin distinguir mayúsculas', async () => {
    await renderHome({ names: ['snatch', 'Back SQ', 'clean'] });
    const list = await screen.findByRole('list');
    await within(list).findByText('snatch');
    const names = within(list)
      .getAllByRole('listitem')
      .map((li) => li.querySelector('.bv-row__name > span')?.textContent);
    expect(names).toEqual(['Back SQ', 'clean', 'snatch']);
  });

  // REG-A8
  it('EJE-A5: cada fila lleva al detalle y muestra la marca vigente', async () => {
    const { ids } = await renderHome({ names: [['Back SQ', 72.5]] });
    const row = await screen.findByRole('link', { name: /Back SQ/ });
    expect(row).toHaveAttribute('href', `/exercises/${ids[0]}`);
    expect(row).toHaveTextContent('72,5 kg');
  });

  it('EJE-A8, USO-A16: «Nuevo ejercicio» es un «+» junto al título, sin barra fija abajo', async () => {
    await renderHome({ names: ['Back SQ'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    const add = screen.getByRole('link', { name: 'Nuevo ejercicio' });
    expect(add).toHaveAttribute('href', '/exercises/new');
    expect(add).toHaveClass('bv-icon-button');
    // Es la acción principal del inicio: va relleno de acento (FE-45).
    expect(add).toHaveAttribute('data-tone', 'accent');
    const title = screen.getByRole('heading', { level: 1, name: 'Tus ejercicios' });
    expect(title.parentElement).toContainElement(add);
    // El título no suma el nombre del botón.
    expect(title).not.toContainElement(add);
    expect(document.querySelector('.bv-cta-bar')).toBeNull();
    expect(screen.queryByText('Todavía no cargaste ejercicios')).toBeNull();
  });
});

describe('Catálogo del profe (CAT-A7, A13, A14)', () => {
  it('CAT-A7: catálogo y propios en una sola lista, en orden y con el buscador', async () => {
    const user = userEvent.setup();
    await renderHome({ names: ['Muscle-up'], catalog: [{ id: 'snatch', name: 'Snatch' }] });
    const row = await screen.findByRole('link', { name: /Snatch/ });
    expect(row).toHaveAttribute('href', '/exercises/snatch');
    expect(row).toHaveTextContent('Sin RM');
    await screen.findByRole('link', { name: /Muscle-up/ });
    expect(shownNames()).toEqual(['Muscle-up', 'Snatch']);

    await user.type(screen.getByRole('searchbox', { name: 'Buscar ejercicio' }), 'snat');
    expect(shownNames()).toEqual(['Snatch']);
  });

  it('CAT-A13: uno borrado por el profe sin marcas del atleta no aparece', async () => {
    await renderHome({
      names: ['Muscle-up'],
      catalog: [{ id: 'snatch', name: 'Snatch', deleted: true }],
    });
    await screen.findByRole('link', { name: /Muscle-up/ });
    expect(screen.queryByText('Snatch')).toBeNull();
  });

  it('CAT-A14: con marcas, sigue en la lista con "Eliminado por el profe"', async () => {
    const { backend } = await renderHome({ catalog: [{ id: 'snatch', name: 'Snatch' }] });
    await screen.findByRole('link', { name: /Snatch/ });
    await act(async () => {
      await backend
        .exercisesFor('ana')
        .addEntry('snatch', { rmKg: 70, reps: null, date: '2026-12-01', comment: null });
      backend.putCatalogItem({
        id: 'snatch',
        name: 'Snatch',
        gimnastico: false,
        observacion: null,
        deleted: true,
      });
    });
    const row = screen.getByRole('link', { name: /Snatch/ });
    expect(row).toHaveTextContent('Eliminado por el profe');
    expect(row).toHaveTextContent('70 kg');
  });
});

describe('Encabezado del inicio (USO-A13)', () => {
  it('muestra «Instalar app» primero cuando el navegador ofrece instalar (APA-A7)', async () => {
    await renderHome({ names: ['Clean'] });
    const header = await screen.findByRole('banner');
    expect(within(header).getByRole('link', { name: 'Estadísticas' })).toBeVisible();
    expect(within(header).queryByRole('button', { name: 'Instalar app' })).toBeNull();
    act(() => {
      window.dispatchEvent(
        Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
          prompt: async () => {},
          userChoice: new Promise(() => {}),
        }),
      );
    });
    // Se espera: el encabezado aparece un instante antes de que el botón se suscriba.
    const install = await within(header).findByRole('button', { name: 'Instalar app' });
    expect(header.querySelector('.bv-header__actions')?.firstElementChild).toBe(install);
    act(() => installPrompt.clear());
  });
});

/** Nombres de la lista, en orden: primero los que tienen marca (USO-A10). */
function shownNames() {
  return screen
    .getAllByRole('listitem')
    .map((li) => li.querySelector('.bv-row__name > span')?.textContent);
}

describe('Primero lo tuyo y tag «Nuevo» (USO-A10, A11)', () => {
  const CATALOG = [
    { id: 'snatch', name: 'Snatch' },
    { id: 'clean', name: 'Clean' },
  ];
  const unmarked = () => screen.queryByRole('region', { name: 'Sin marca' });
  const row = (name: RegExp) => screen.findByRole('link', { name });

  it('USO-A10: con marca primero y «Sin marca» después, cada grupo en el orden elegido', async () => {
    const user = userEvent.setup();
    await renderHome({
      names: [
        ['Zercher', 90],
        ['Push Press', 60],
      ],
      catalog: CATALOG,
    });
    await row(/Zercher/);
    expect(shownNames()).toEqual(['Push Press', 'Zercher', 'Clean', 'Snatch']);
    const group = unmarked() as HTMLElement;
    expect(within(group).getByRole('heading', { level: 2, name: 'Sin marca' })).toBeVisible();
    expect(within(group).getAllByRole('listitem')).toHaveLength(2);

    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    await user.click(screen.getByRole('button', { name: 'Carga' }));
    expect(shownNames()).toEqual(['Zercher', 'Push Press', 'Clean', 'Snatch']);
  });

  it('USO-A10: la búsqueda filtra en los dos grupos; con uno solo no hay título', async () => {
    const user = userEvent.setup();
    await renderHome({ names: ['Power clean'], catalog: CATALOG });
    await row(/Power clean/);
    const search = screen.getByRole('searchbox', { name: 'Buscar ejercicio' });
    await user.type(search, 'clean');
    expect(shownNames()).toEqual(['Power clean', 'Clean']);
    expect(unmarked()).not.toBeNull();

    await user.type(search, '{Control>}a{/Control}');
    await user.clear(search);
    await user.type(search, 'snat');
    expect(shownNames()).toEqual(['Snatch']);
    expect(unmarked()).toBeNull();
  });

  it('USO-A10: sin ninguna marca la lista va sin título', async () => {
    await renderHome({ catalog: CATALOG });
    await row(/Snatch/);
    expect(unmarked()).toBeNull();
    expect(shownNames()).toEqual(['Clean', 'Snatch']);
  });

  it('COM-A18: con el orden «Sin marca», esos van primero y el resto bajo «Con marca»', async () => {
    const user = userEvent.setup();
    await renderHome({
      names: [
        ['Zercher', 90],
        ['Push Press', 60],
      ],
      catalog: CATALOG,
    });
    await row(/Zercher/);
    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    await user.click(screen.getByRole('button', { name: 'Sin marca' }));

    expect(shownNames()).toEqual(['Clean', 'Snatch', 'Push Press', 'Zercher']);
    expect(screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Sin marca',
      'Con marca',
    ]);
    const group = screen.getByRole('region', { name: 'Con marca' });
    expect(within(group).getAllByRole('listitem')).toHaveLength(2);
    expect(localStorage.getItem('bv-sort')).toBe('unmarked');
  });

  it('COM-A18: si todos tienen marca, o ninguno, no hay títulos', async () => {
    localStorage.setItem('bv-sort', 'unmarked');
    await renderHome({ names: ['Zercher', 'Clean'] });
    await row(/Zercher/);
    expect(screen.queryByRole('region')).toBeNull();
    expect(shownNames()).toEqual(['Clean', 'Zercher']);
  });

  it('USO-A11: uno del catálogo posterior a la cuenta lleva «Nuevo» hasta la primera marca, sin señal también', async () => {
    const { backend } = await renderHome({ names: ['Power clean'], catalog: CATALOG });
    expect(await row(/Snatch/)).toHaveTextContent('Nuevo');
    // Los propios nunca.
    expect(await row(/Power clean/)).not.toHaveTextContent('Nuevo');

    backend.setOnline(false);
    await act(async () => {
      await backend
        .exercisesFor('ana')
        .addEntry('snatch', { rmKg: 70, reps: null, date: '2026-12-01', comment: null });
    });
    expect(await row(/Snatch/)).not.toHaveTextContent('Nuevo');
    expect(await row(/^Clean/)).toHaveTextContent('Nuevo');
  });

  it('USO-A11: una cuenta creada después del catálogo no ve ningún «Nuevo»', async () => {
    await renderHome({ catalog: CATALOG, catalogFirst: true });
    await row(/Snatch/);
    expect(screen.queryByText('Nuevo')).toBeNull();
  });
});

describe('Buscar (EJE-A23, EJE-A25)', () => {
  it('EJE-A23: filtra al tipear por parte del nombre, sin mayúsculas ni acentos', async () => {
    const user = userEvent.setup();
    await renderHome({ names: ['Back SQ', 'Front SQ', 'Snatch', 'Traccion'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    const search = screen.getByRole('searchbox', { name: 'Buscar ejercicio' });
    expect(search).toHaveAttribute('placeholder', 'Buscar…');

    await user.type(search, 'sq');
    expect(shownNames()).toEqual(['Back SQ', 'Front SQ']);

    await user.clear(search);
    await user.type(search, 'TRACCIÓN');
    expect(shownNames()).toEqual(['Traccion']);
  });

  it('EJE-A23: el botón de limpiar vacía la búsqueda y devuelve el foco al campo', async () => {
    const user = userEvent.setup();
    await renderHome({ names: ['Back SQ', 'Snatch'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    const search = screen.getByRole('searchbox', { name: 'Buscar ejercicio' });
    expect(screen.queryByRole('button', { name: 'Borrar búsqueda' })).toBeNull();

    await user.type(search, 'sna');
    await user.click(screen.getByRole('button', { name: 'Borrar búsqueda' }));
    expect(search).toHaveValue('');
    expect(search).toHaveFocus();
    expect(shownNames()).toEqual(['Back SQ', 'Snatch']);
  });

  it('EJE-A23: la búsqueda no se recuerda al cerrar y volver a abrir la app', async () => {
    const user = userEvent.setup();
    const { unmount } = await renderHome({ names: ['Back SQ', 'Snatch'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    await user.type(screen.getByRole('searchbox', { name: 'Buscar ejercicio' }), 'sna');
    unmount();

    await renderHome({ names: ['Back SQ', 'Snatch'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    expect(screen.getByRole('searchbox', { name: 'Buscar ejercicio' })).toHaveValue('');
  });

  it('EJE-A25, USO-A16: sin coincidencias, mensaje con la búsqueda, «Limpiar búsqueda» y el «+» visible', async () => {
    const user = userEvent.setup();
    await renderHome({ names: ['Back SQ'] });
    await screen.findByRole('link', { name: /Back SQ/ });
    const search = screen.getByRole('searchbox', { name: 'Buscar ejercicio' });

    await user.type(search, 'muscle');
    expect(screen.getByText('No hay ejercicios que coincidan con «muscle».')).toBeVisible();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('link', { name: 'Nuevo ejercicio' })).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Limpiar búsqueda' }));
    expect(search).toHaveValue('');
    expect(shownNames()).toEqual(['Back SQ']);
  });

  it('sin ejercicios no hay buscador: manda el estado vacío (EJE-A7)', async () => {
    await renderHome();
    await screen.findByRole('heading', { name: 'Todavía no cargaste ejercicios' });
    expect(screen.queryByRole('searchbox')).toBeNull();
  });
});

function sortDialog() {
  const el = document.querySelector('dialog');
  if (!el) throw new Error('sin <dialog>');
  return el;
}

describe('Ordenar (EJE-A24)', () => {
  const NAMES: [string, number][] = [
    ['Snatch', 60],
    ['Back SQ', 120],
    ['Clean', 80],
  ];

  it('EJE-A24: por defecto ordena por nombre y el botón lo dice', async () => {
    await renderHome({ names: NAMES });
    await screen.findByRole('link', { name: /Back SQ/ });
    expect(screen.getByRole('button', { name: 'Ordenar: Nombre' })).toBeVisible();
    expect(shownNames()).toEqual(['Back SQ', 'Clean', 'Snatch']);
  });

  it('EJE-A24: el menú «Ordenar por» ofrece los cuatro criterios y se cierra al elegir', async () => {
    const user = userEvent.setup();
    await renderHome({ names: NAMES });
    await screen.findByRole('link', { name: /Back SQ/ });

    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    const menu = screen.getByRole('dialog', { name: 'Ordenar por' });
    const options = within(menu)
      .getAllByRole('button')
      .filter((b) => b.hasAttribute('aria-pressed'));
    expect(options.map((b) => b.textContent)).toEqual([
      'Nombre',
      'Carga',
      'Última actualización',
      'Sin marca',
    ]);
    expect(within(menu).getByRole('button', { name: 'Nombre' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await user.click(within(menu).getByRole('button', { name: 'Carga' }));
    // La devolución del foco al botón es del <dialog> nativo: se verifica en el navegador.
    expect(sortDialog().open).toBe(false);
    expect(screen.getByRole('button', { name: 'Ordenar: Carga' })).toBeVisible();
    expect(shownNames()).toEqual(['Back SQ', 'Clean', 'Snatch']);
  });

  it('EJE-A24: por carga, de más a menos kg', async () => {
    const user = userEvent.setup();
    await renderHome({
      names: [
        ['Snatch', 60],
        ['Air SQ', 40],
        ['Clean', 80],
      ],
    });
    await screen.findByRole('link', { name: /Snatch/ });
    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    await user.click(screen.getByRole('button', { name: 'Carga' }));
    expect(shownNames()).toEqual(['Clean', 'Snatch', 'Air SQ']);
  });

  it('EJE-A24: Escape cierra el menú sin cambiar el orden', async () => {
    const user = userEvent.setup();
    await renderHome({ names: NAMES });
    await screen.findByRole('link', { name: /Back SQ/ });
    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    act(() => pressEscape(sortDialog()));
    expect(sortDialog().open).toBe(false);
    expect(screen.getByRole('button', { name: 'Ordenar: Nombre' })).toBeVisible();
  });

  it('EJE-A24: la elección se recuerda en el dispositivo', async () => {
    const user = userEvent.setup();
    const { unmount } = await renderHome({ names: NAMES });
    await screen.findByRole('link', { name: /Back SQ/ });
    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    await user.click(screen.getByRole('button', { name: 'Última actualización' }));
    expect(localStorage.getItem('bv-sort')).toBe('updated');
    unmount();

    await renderHome({ names: NAMES });
    expect(
      await screen.findByRole('button', { name: 'Ordenar: Última actualización' }),
    ).toBeVisible();
  });

  it('EJE-A24: el orden se aplica sobre lo filtrado', async () => {
    const user = userEvent.setup();
    await renderHome({
      names: [
        ['Back SQ', 120],
        ['Front SQ', 140],
        ['Snatch', 60],
      ],
    });
    await screen.findByRole('link', { name: /Back SQ/ });
    await user.click(screen.getByRole('button', { name: 'Ordenar: Nombre' }));
    await user.click(screen.getByRole('button', { name: 'Carga' }));
    await user.type(screen.getByRole('searchbox', { name: 'Buscar ejercicio' }), 'sq');
    expect(shownNames()).toEqual(['Front SQ', 'Back SQ']);
  });
});
