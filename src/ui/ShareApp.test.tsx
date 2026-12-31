import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { fakeRepositories } from '../test/fakes';
import type { MemoryBackend } from '../test/memoryRepositories';
import { APP_QR } from './appQr';
import { ShareApp } from './ShareApp';

const MESSAGE =
  "Sumate a RM DN'T-QT., la app del box para registrar tus RMs y saber cuánto cargar: https://rmdontquit.site";
const UNREAD = 'No pudimos leer el código de acceso. Probá de nuevo con conexión.';

async function open(prepare?: (backend: MemoryBackend) => unknown) {
  const user = userEvent.setup();
  const { repositories, backend } = fakeRepositories();
  await prepare?.(backend);
  const published = vi.spyOn(repositories.access, 'published');
  render(
    <RepositoriesProvider value={repositories}>
      <ShareApp audience="admin" />
    </RepositoriesProvider>,
  );
  expect(published).not.toHaveBeenCalled();
  await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
  await act(async () => {});
  return {
    user,
    backend,
    published,
    dialog: screen.getByRole('dialog', { name: 'Compartir la app' }),
  };
}

const publish =
  (code: string, message: string | null = null) =>
  (backend: MemoryBackend) =>
    backend.access.publish({ code, message });

const whatsapp = (dialog: HTMLElement) =>
  within(dialog).findByRole('link', { name: 'Enviar por WhatsApp' });

const textOf = (link: HTMLElement) =>
  new URL(link.getAttribute('href') ?? '').searchParams.get('text');

describe('ShareApp (spec 015)', () => {
  it('USO-A20: abre un diálogo con el QR y «Enviar por WhatsApp», y se cierra', async () => {
    const { user, dialog } = await open();
    expect(within(dialog).getByRole('img', { name: 'Código QR de la app' })).toBeInTheDocument();
    expect(await whatsapp(dialog)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  // Invertido, muchos lectores no lo toman: el recuadro usa siempre los tokens del tema claro.
  it('USO-A21: el QR es el generado y va en un recuadro con tema claro', async () => {
    const { dialog } = await open();
    const qr = within(dialog).getByRole('img', { name: 'Código QR de la app' });
    expect(qr).toHaveAttribute('viewBox', APP_QR.viewBox);
    expect(qr.querySelector('path')).toHaveAttribute('d', APP_QR.path);
    expect(qr.closest('[data-theme]')).toHaveAttribute('data-theme', 'light');
  });

  it('USO-A21: también muestra la dirección escrita, la pública y no la del navegador', async () => {
    const { dialog } = await open();
    expect(within(dialog).getByText('rmdontquit.site')).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent(window.location.host);
  });

  it('USO-A22: el link abre WhatsApp con el mensaje escrito, sin destinatario', async () => {
    const { dialog } = await open();
    const link = await whatsapp(dialog);
    const url = new URL(link.getAttribute('href') ?? '');
    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams.keys()]).toEqual(['text']);
    // Aparte: la app instalada sigue donde estaba.
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});

describe('ShareApp con código de acceso (ACC-A14)', () => {
  it('ACC-A14: sin código publicado, solo el link', async () => {
    const { dialog } = await open();
    expect(textOf(await whatsapp(dialog))).toBe(MESSAGE);
    expect(dialog).not.toHaveTextContent('Código de acceso');
  });

  it('ACC-A14: con uno publicado lo muestra y lo suma al mensaje, en otra línea', async () => {
    const { dialog } = await open(publish('BOX234'));
    expect(textOf(await whatsapp(dialog))).toBe(`${MESSAGE}\nCódigo de acceso: BOX234`);
    expect(within(dialog).getByText('BOX234')).toBeInTheDocument();
  });

  it('ACC-A14: el comentario del profe viaja en el mensaje, después del código', async () => {
    const { dialog } = await open(publish('BOX234', 'Cuota de enero.'));
    expect(textOf(await whatsapp(dialog))).toBe(
      `${MESSAGE}\nCódigo de acceso: BOX234\nCuota de enero.`,
    );
  });

  it('ACC-A14: cada vez que se abre lleva el último, nunca el anterior', async () => {
    const { user, dialog, backend } = await open(publish('BOX234'));
    await whatsapp(dialog);
    await user.click(within(dialog).getByRole('button', { name: 'Cerrar' }));
    await publish('NUEVO2')(backend);
    await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
    expect(textOf(await whatsapp(dialog))).toBe(`${MESSAGE}\nCódigo de acceso: NUEVO2`);
    expect(dialog).not.toHaveTextContent('BOX234');
  });

  it('ACC-A14: si no se pudo leer lo dice, no ofrece enviar y se puede reintentar', async () => {
    const { user, dialog, backend } = await open(async (b) => {
      await publish('BOX234')(b);
      b.setOnline(false);
    });
    expect(await within(dialog).findByRole('alert')).toHaveTextContent(UNREAD);
    expect(within(dialog).queryByText('Enviar por WhatsApp')).not.toBeInTheDocument();
    expect(within(dialog).getByRole('img', { name: 'Código QR de la app' })).toBeInTheDocument();
    backend.setOnline(true);
    await user.click(within(dialog).getByRole('button', { name: 'Reintentar' }));
    expect(textOf(await whatsapp(dialog))).toContain('Código de acceso: BOX234');
  });
});

describe('ShareApp para el atleta (spec 019)', () => {
  const NOTICE = "Solo para la gente de Don't Quit";
  const notice = () => screen.queryByRole('dialog', { name: NOTICE });
  const shared = () => screen.queryByRole('dialog', { name: 'Compartir la app' });

  async function openNotice() {
    const user = userEvent.setup();
    const { repositories } = fakeRepositories();
    const published = vi.spyOn(repositories.access, 'published');
    render(
      <RepositoriesProvider value={repositories}>
        <ShareApp audience="athlete" />
      </RepositoriesProvider>,
    );
    await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
    return { user, published };
  }

  it('COM-A2: primero avisa que es solo para el box, con el foco en «Cancelar»', async () => {
    await openNotice();
    expect(notice()).toHaveAccessibleDescription(
      "Esta app es exclusiva para quienes entrenan en el box. Compartila solo con tus compañeros de Don't Quit.",
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    expect(screen.queryByRole('img', { name: 'Código QR de la app' })).toBeNull();
  });

  it('COM-A2: «Cancelar» cierra sin mostrar el QR, y el aviso sale de nuevo la próxima', async () => {
    const { user } = await openNotice();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
    expect(notice()).toBeInTheDocument();
  });

  it('COM-A3: «Aceptar» muestra el QR y WhatsApp sin el código, y no lo pide al servidor', async () => {
    const { user, published } = await openNotice();
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    expect(notice()).toBeNull();
    const dialog = shared() as HTMLElement;
    expect(within(dialog).getByRole('img', { name: 'Código QR de la app' })).toBeInTheDocument();
    expect(within(dialog).getByText('Pedile el código de acceso a la profe.')).toBeInTheDocument();
    expect(textOf(await whatsapp(dialog))).toBe(
      `${MESSAGE}\nPedile el código de acceso a la profe.`,
    );
    expect(published).not.toHaveBeenCalled();
  });

  it('COM-A2: después de compartir, la próxima vez avisa otra vez', async () => {
    const { user } = await openNotice();
    await user.click(screen.getByRole('button', { name: 'Aceptar' }));
    await user.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
    expect(notice()).toBeInTheDocument();
    expect(shared()).toBeNull();
  });
});
