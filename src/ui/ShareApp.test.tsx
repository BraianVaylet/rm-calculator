import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { APP_QR } from './appQr';
import { ShareApp } from './ShareApp';

async function open() {
  const user = userEvent.setup();
  render(<ShareApp />);
  await user.click(screen.getByRole('button', { name: 'Compartir la app' }));
  return { user, dialog: screen.getByRole('dialog', { name: 'Compartir la app' }) };
}

describe('ShareApp (spec 015)', () => {
  it('USO-A20: abre un diálogo con el QR y «Enviar por WhatsApp», y se cierra', async () => {
    const { user, dialog } = await open();
    expect(within(dialog).getByRole('img', { name: 'Código QR de la app' })).toBeInTheDocument();
    expect(within(dialog).getByRole('link', { name: 'Enviar por WhatsApp' })).toBeInTheDocument();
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
    expect(within(dialog).getByText('rm-calculator-bv.web.app')).toBeInTheDocument();
    expect(dialog).not.toHaveTextContent(window.location.host);
  });

  it('USO-A22: el link abre WhatsApp con el mensaje escrito, sin destinatario', async () => {
    const { dialog } = await open();
    const link = within(dialog).getByRole('link', { name: 'Enviar por WhatsApp' });
    const url = new URL(link.getAttribute('href') ?? '');
    expect(url.origin + url.pathname).toBe('https://wa.me/');
    expect([...url.searchParams.keys()]).toEqual(['text']);
    expect(url.searchParams.get('text')).toBe(
      'Sumate a RM-DQ, la app del box para registrar tus RMs y saber cuánto cargar: https://rm-calculator-bv.web.app',
    );
    // Aparte: la app instalada sigue donde estaba.
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', 'noopener noreferrer');
  });
});
