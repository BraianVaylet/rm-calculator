import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { RequireAuth } from '../app/guards';
import { SessionProvider } from '../app/session';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { ACCESS_CODE_PATTERN } from '../domain/limits';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';
import { AccessAdminPage } from './AccessAdmin';

// Spec 016 (ACC-A9..A12): el código de acceso visto por el profe.

const WARNING =
  'Todos los atletas van a tener que cargarlo para seguir usando la app. En Estadísticas vas a ver a cada uno cuando lo cargue.';

type Repositories = ReturnType<typeof fakeRepositories>['repositories'];

async function setup({
  admin = true,
  prepare,
}: {
  admin?: boolean;
  prepare?: (backend: MemoryBackend, repositories: Repositories) => unknown;
} = {}) {
  const auth = new FakeAuthService(makeUser({ uid: 'profe' }));
  const { repositories, backend } = fakeRepositories(auth);
  await backend.account.ensureSeeded('profe', 'Profe', '2026-12-01');
  for (const [uid, alias] of [
    ['zoe', 'Zoe'],
    ['ana', 'Ana'],
    ['beto', 'Beto'],
  ] as const) {
    await backend.account.ensureSeeded(uid, alias, '2026-12-01');
  }
  if (admin) backend.setAdmin('profe');
  await prepare?.(backend, repositories);
  const router = createMemoryRouter(
    [
      {
        element: <RequireAuth />,
        children: [
          { path: '/cuenta', element: <h1>Tu cuenta</h1> },
          { path: '/cuenta/codigo', element: <AccessAdminPage /> },
        ],
      },
    ],
    { initialEntries: ['/cuenta/codigo'] },
  );
  render(
    <RepositoriesProvider value={repositories}>
      <SessionProvider>
        <RouterProvider router={router} />
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { user: userEvent.setup(), router, repositories, backend };
}

const publish =
  (message: string | null = null) =>
  (backend: MemoryBackend) =>
    backend.access.publish({ code: 'BOX234', message });
const button = (name: string) => screen.findByRole('button', { name });
const dialog = () => screen.getByRole('dialog', { name: /^Publicar un código/ });
const codeField = () => within(dialog()).getByRole('textbox', { name: 'Código' });

afterEach(() => {
  vi.useRealTimers();
});

describe('quién entra (ACC-A9)', () => {
  it('ACC-A9: un atleta que abre la dirección va a «Tu cuenta»', async () => {
    const { router } = await setup({ admin: false });
    expect(await screen.findByRole('heading', { name: 'Tu cuenta' })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/cuenta');
  });

  it('ACC-A9: el profe la ve, con «‹» a «Tu cuenta»', async () => {
    await setup();
    expect(await screen.findByRole('link', { name: 'Volver a Tu cuenta' })).toHaveAttribute(
      'href',
      '/cuenta',
    );
  });
});

describe('el código vigente (ACC-A10)', () => {
  it('ACC-A10: sin código publicado lo explica y ofrece publicarlo', async () => {
    await setup();
    expect(await button('Publicar un código')).toBeInTheDocument();
    expect(
      screen.getByText(
        'Todavía no publicaste un código. Cualquiera con el link puede crear una cuenta y entrar.',
      ),
    ).toBeInTheDocument();
  });

  it('ACC-A10: con uno publicado muestra código, comentario, cuándo y cuántos lo cargaron', async () => {
    await setup({
      prepare: async (backend) => {
        await publish('Cuota al día.')(backend);
        await backend.access.redeem('ana', 'BOX234');
        await backend.access.redeem('zoe', 'BOX234');
      },
    });
    expect(await screen.findByText('BOX234')).toBeInTheDocument();
    expect(screen.getByText('Cuota al día.')).toBeInTheDocument();
    expect(screen.getByText('Publicado hoy')).toBeInTheDocument();
    expect(await screen.findByText('Lo cargaron 2 atletas')).toBeInTheDocument();
    expect(await button('Publicar un código nuevo')).toBeInTheDocument();
  });

  it.each([
    [[], 'Todavía no lo cargó nadie.'],
    [['ana'], 'Lo cargó 1 atleta'],
  ])('ACC-A10: cuántos lo cargaron: %j', async (uids, text) => {
    await setup({
      prepare: async (backend) => {
        await publish()(backend);
        for (const uid of uids) await backend.access.redeem(uid, 'BOX234');
      },
    });
    expect(await screen.findByText(text)).toBeInTheDocument();
  });

  it('ACC-A10: «Copiar» copia el código y lo confirma', async () => {
    const { user } = await setup({ prepare: publish() });
    await user.click(await button('Copiar'));
    expect(await button('Copiado')).toBeInTheDocument();
    expect(await navigator.clipboard.readText()).toBe('BOX234');
  });

  it('ACC-A16: «Enviar por WhatsApp» lleva el código, el comentario y la dirección', async () => {
    await setup({ prepare: publish('Cuota al día.') });
    const link = await screen.findByRole('link', { name: 'Enviar por WhatsApp' });
    const url = new URL(link.getAttribute('href') ?? '');
    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams]).toEqual([
      [
        'text',
        "Código de acceso de RM DN'T-QT.: BOX234\nCuota al día.\nhttps://rm-calculator-bv.web.app",
      ],
    ]);
    // Aparte: la app instalada sigue donde estaba.
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });

  it('ACC-A16: es el único primario: publicar otro código queda secundario', async () => {
    await setup({ prepare: publish() });
    expect(await screen.findByRole('link', { name: 'Enviar por WhatsApp' })).toHaveAttribute(
      'data-variant',
      'primary',
    );
    expect(await button('Publicar un código nuevo')).toHaveAttribute('data-variant', 'secondary');
  });

  it('ACC-A16: sin código publicado no hay qué enviar', async () => {
    await setup();
    await button('Publicar un código');
    expect(screen.queryByText('Enviar por WhatsApp')).not.toBeInTheDocument();
  });

  it('ACC-A10: si el navegador no deja copiar, no dice que copió', async () => {
    const { user } = await setup({ prepare: publish() });
    const copy = await button('Copiar');
    const writeText = vi
      .spyOn(navigator.clipboard, 'writeText')
      .mockRejectedValue(new DOMException('denied', 'NotAllowedError'));
    await user.click(copy);
    expect(writeText).toHaveBeenCalled();
    expect(await button('Copiar')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Copiado' })).not.toBeInTheDocument();
  });

  it('ACC-A10: sin señal lo dice y se puede reintentar', async () => {
    const { user, backend } = await setup({
      prepare: async (b) => {
        await publish()(b);
        // El rol se consulta con señal; el código, después.
        const isAdmin = b.account.isAdmin;
        b.account.isAdmin = async (uid) => {
          const result = await isAdmin(uid);
          b.setOnline(false);
          return result;
        };
      },
    });
    expect(await screen.findByRole('alert')).toHaveTextContent('Necesitás conexión para esto.');
    backend.setOnline(true);
    await user.click(await button('Reintentar'));
    expect(await screen.findByText('BOX234')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('publicar (ACC-A11)', () => {
  it('ACC-A11: propone un código, explica qué pasa y lo publica con el comentario', async () => {
    const { user, backend } = await setup();
    await user.click(await button('Publicar un código'));
    const proposed = (codeField() as HTMLInputElement).value;
    expect(proposed).toMatch(ACCESS_CODE_PATTERN);
    expect(within(dialog()).getByText(WARNING)).toBeInTheDocument();
    const comment = within(dialog()).getByRole('textbox', { name: 'Comentario (opcional)' });
    expect(comment).toHaveAccessibleDescription('Lo ven los atletas en la pantalla del código.');
    await user.type(comment, 'Cuota de enero');
    await user.click(within(dialog()).getByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText(proposed)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await backend.access.published()).toMatchObject({
      code: proposed,
      message: 'Cuota de enero',
    });
  });

  it('ACC-A11: acepta uno propio y rechaza el que no cumple, sin publicar', async () => {
    const { user, backend } = await setup({ prepare: publish() });
    await user.click(await button('Publicar un código nuevo'));
    await user.clear(codeField());
    await user.type(codeField(), 'corto');
    await user.click(within(dialog()).getByRole('button', { name: 'Publicar' }));
    await waitFor(() =>
      expect(codeField()).toHaveAccessibleDescription('Entre 6 y 20 letras o números'),
    );
    expect(await backend.access.published()).toMatchObject({ code: 'BOX234' });
    await user.clear(codeField());
    await user.type(codeField(), 'verano 2027');
    await user.click(within(dialog()).getByRole('button', { name: 'Publicar' }));
    expect(await screen.findByText('VERANO2027')).toBeInTheDocument();
    expect(await screen.findByText('Todavía no lo cargó nadie.')).toBeInTheDocument();
  });

  it('ACC-A11: sin señal lo dice, no publica y conserva lo escrito', async () => {
    const { user, backend } = await setup({ prepare: publish() });
    await user.click(await button('Publicar un código nuevo'));
    backend.setOnline(false);
    const proposed = (codeField() as HTMLInputElement).value;
    await user.click(within(dialog()).getByRole('button', { name: 'Publicar' }));
    expect(await within(dialog()).findByRole('alert')).toHaveTextContent(
      'Necesitás conexión para esto.',
    );
    expect(codeField()).toHaveValue(proposed);
  });

  it('ACC-A11: tocar dos veces publica uno solo', async () => {
    const { user, repositories } = await setup();
    const spy = vi.spyOn(repositories.access, 'publish');
    await user.click(await button('Publicar un código'));
    await user.dblClick(within(dialog()).getByRole('button', { name: 'Publicar' }));
    await button('Copiar');
    expect(spy).toHaveBeenCalledTimes(1);
  });
});

describe('quién lo cargó (ACC-A12)', () => {
  const names = (list: string) =>
    within(screen.getByRole('list', { name: list }))
      .getAllByRole('listitem')
      .map((item) => item.textContent);

  it('ACC-A12: las dos listas por alias, con la fecha de la lectura; se piden al tocar', async () => {
    const { user, repositories } = await setup({
      prepare: async (backend) => {
        await publish()(backend);
        await backend.access.redeem('beto', 'BOX234');
      },
    });
    const list = vi.spyOn(repositories.athletes, 'list');
    const show = await button('Ver quién lo cargó');
    expect(list).not.toHaveBeenCalled();
    await user.click(show);
    expect(await screen.findByRole('list', { name: 'Con el código' })).toBeInTheDocument();
    expect(names('Con el código')).toEqual(['Beto']);
    expect(names('Sin el código')).toEqual(['Ana', 'Zoe']);
    expect(screen.getByText(/Última actualización: /)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Con el código' })).toBeInTheDocument();
  });

  it('ACC-A12: si se publicó después de la lectura del día, avisa que es para mañana', async () => {
    const { user } = await setup({
      prepare: async (backend, repositories) => {
        await publish()(backend);
        const today = await repositories.athletes.list('profe');
        repositories.athletes.list = async () => today;
        await backend.access.publish({ code: 'NUEVO2', message: null });
      },
    });
    await user.click(await button('Ver quién lo cargó'));
    expect(
      await screen.findByText('Mañana vas a ver acá quién cargó este código.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('list')).not.toBeInTheDocument();
  });

  it('ACC-A12: si la lectura falla lo dice y se puede reintentar', async () => {
    const { user, repositories } = await setup({ prepare: publish() });
    const list = vi.spyOn(repositories.athletes, 'list');
    list.mockRejectedValueOnce(new Error('x'));
    await user.click(await button('Ver quién lo cargó'));
    expect(await screen.findByRole('alert')).toHaveTextContent('Ocurrió un error inesperado.');
    await user.click(await button('Reintentar'));
    expect(await screen.findByRole('list', { name: 'Sin el código' })).toBeInTheDocument();
  });
});
