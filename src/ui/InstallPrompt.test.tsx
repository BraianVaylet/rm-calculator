import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallPromptStore } from '../lib/pwaInstall';
import { pressEscape } from '../test/dialog';
import { InstallPrompt, type InstallPromptSession } from './InstallPrompt';

// APA-A12 (007 tech §5.2): store sobre un EventTarget propio, detección, reloj y
// sesión inyectados; el silencio vive en localStorage (`bv-install-dismissed`).
const NOW = Date.UTC(2026, 11, 14, 12);
const DAY = 86_400_000;
const KEY = 'bv-install-dismissed';

function setup({
  standalone = false,
  ios = false,
  session = { shown: false } as InstallPromptSession,
} = {}) {
  const target = new EventTarget() as Window;
  const store = createInstallPromptStore(target);
  const view = render(
    <InstallPrompt
      store={store}
      standalone={standalone}
      ios={ios}
      now={() => NOW}
      session={session}
    />,
  );
  return { target, store, session, view };
}

function firePrompt(target: Window) {
  let choose!: () => void;
  const choice = new Promise<{ outcome: 'accepted' | 'dismissed' }>((resolve) => {
    choose = () => resolve({ outcome: 'accepted' });
  });
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: choice,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return { event, choose };
}

const dialog = () => screen.queryByRole('dialog', { name: 'Instalá la app' });
const MESSAGE =
  'Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el peso aunque en el box no haya conexión.';

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('InstallPrompt con prompt nativo (APA-A12)', () => {
  it('se abre al llegar el prompt, con el texto y «Ahora no» antes de «Instalar»', () => {
    const { target } = setup();
    expect(dialog()).toBeNull();
    firePrompt(target);
    const open = dialog() as HTMLElement;
    expect(open).toHaveAccessibleDescription(MESSAGE);
    const buttons = within(open)
      .getAllByRole('button')
      .map((b) => b.getAttribute('aria-label') ?? b.textContent);
    expect(buttons).toEqual(['Cerrar', 'Ahora no', 'Instalar']);
    expect(within(open).queryByRole('list')).toBeNull();
  });
});

describe('InstallPrompt: instalar y descartar (APA-A12)', () => {
  it('«Instalar» cierra, abre el diálogo nativo, silencia y limpia el prompt al elegir', async () => {
    const { target, store } = setup();
    const { event, choose } = firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    expect(dialog()).toBeNull();
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(localStorage.getItem(KEY)).toBe(String(NOW));
    expect(store.get()).not.toBeNull();
    await act(async () => choose());
    expect(store.get()).toBeNull();
  });

  it.each(['Ahora no', 'Cerrar'])('«%s» cierra y silencia desde ahora', async (name) => {
    const { target, store } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name }));
    expect(dialog()).toBeNull();
    expect(localStorage.getItem(KEY)).toBe(String(NOW));
    // Descartar el aviso no gasta el prompt: el botón del header sigue sirviendo.
    expect(store.get()).not.toBeNull();
  });

  it('Escape también lo silencia', () => {
    const { target } = setup();
    firePrompt(target);
    act(() => pressEscape(dialog() as HTMLDialogElement));
    expect(dialog()).toBeNull();
    expect(localStorage.getItem(KEY)).toBe(String(NOW));
  });

  it('el foco arranca en «Ahora no»', () => {
    const { target } = setup();
    firePrompt(target);
    expect(screen.getByRole('button', { name: 'Ahora no' })).toHaveFocus();
  });

  it('si el prompt se va con el aviso abierto (instalada por otro lado), se cierra sin silenciar', () => {
    const { target } = setup();
    firePrompt(target);
    act(() => {
      target.dispatchEvent(new Event('appinstalled'));
    });
    expect(dialog()).toBeNull();
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});

describe('InstallPrompt en iPhone/iPad (APA-A12 con los pasos de APA-A8)', () => {
  it('se abre al entrar con los pasos y solo «Ahora no»', () => {
    setup({ ios: true });
    const open = dialog() as HTMLElement;
    expect(open).toHaveAccessibleDescription(MESSAGE);
    expect(within(open).getAllByRole('listitem')).toHaveLength(3);
    expect(within(open).getByText('Compartir').tagName).toBe('STRONG');
    expect(within(open).queryByRole('button', { name: 'Instalar' })).toBeNull();
    expect(within(open).getByRole('button', { name: 'Ahora no' })).toBeInTheDocument();
  });
});

describe('InstallPrompt: cuándo no aparece (APA-A12)', () => {
  it('nunca en la app instalada, aunque haya prompt y sea iOS', () => {
    const { target } = setup({ standalone: true, ios: true });
    firePrompt(target);
    expect(dialog()).toBeNull();
  });

  it('nunca en navegadores sin instalación', () => {
    setup();
    expect(dialog()).toBeNull();
  });

  it.each([
    ['hace 6 días', String(NOW - 6 * DAY), false],
    ['hace 8 días', String(NOW - 8 * DAY), true],
    ['con un valor inválido', 'nunca', true],
  ])('silenciado %s → aparece: %s', (_label, stored, shows) => {
    localStorage.setItem(KEY, stored);
    setup({ ios: true });
    expect(dialog() !== null).toBe(shows);
  });
});

describe('InstallPrompt: una vez por sesión (APA-A12)', () => {
  it('al mostrarse marca la sesión; con la sesión marcada no vuelve', () => {
    const { session, view } = setup({ ios: true });
    expect(session.shown).toBe(true);
    view.unmount();
    // Sin almacenamiento (el silencio no se guardó), la sesión lo frena igual.
    localStorage.clear();
    setup({ ios: true, session });
    expect(dialog()).toBeNull();
  });

  it('silenciado no gasta la sesión', () => {
    localStorage.setItem(KEY, String(NOW - DAY));
    const { session } = setup({ ios: true });
    expect(session.shown).toBe(false);
  });

  it('un segundo prompt en la misma carga no lo reabre', async () => {
    const { target } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    localStorage.clear();
    firePrompt(target);
    expect(dialog()).toBeNull();
  });
});
