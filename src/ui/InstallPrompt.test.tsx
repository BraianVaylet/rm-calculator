import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createInstallPromptStore } from '../lib/pwaInstall';
import { pressEscape } from '../test/dialog';
import { InstallPrompt, type InstallPromptSession } from './InstallPrompt';

// APA-A12 (007) enmendado por la spec 013 (INS): store sobre un EventTarget propio,
// detección y sesión inyectadas; «No volver a preguntar» vive en localStorage.
const KEY = 'bv-install-never';
const HOST = 'rm-dq.web.app';

function setup({
  standalone = false,
  ios = false,
  installable = true,
  session = { shown: false } as InstallPromptSession,
} = {}) {
  const target = new EventTarget() as Window;
  const store = createInstallPromptStore(target);
  const view = render(
    <InstallPrompt
      store={store}
      standalone={standalone}
      ios={ios}
      installable={installable}
      host={HOST}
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

const offer = () => screen.queryByRole('dialog', { name: 'Instalá la app' });
const MESSAGE =
  'Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el peso aunque en el box no haya conexión.';

/** Los tres caminos con algo que ofrecer (INS-A1). */
const WAYS = {
  prompt: () => firePrompt(setup().target),
  iphone: () => setup({ ios: true }),
  firefox: () => setup({ installable: false }),
};

beforeEach(() => localStorage.clear());
afterEach(() => localStorage.clear());

describe('InstallPrompt: la oferta (INS-A4, APA-A12)', () => {
  it.each(Object.keys(WAYS) as (keyof typeof WAYS)[])(
    '%s: texto, casilla sin marcar y «Cancelar» antes de «Instalar», con el foco',
    (way) => {
      WAYS[way]();
      const open = offer() as HTMLElement;
      expect(open).toHaveAccessibleDescription(MESSAGE);
      const buttons = within(open)
        .getAllByRole('button')
        .map((b) => b.getAttribute('aria-label') ?? b.textContent);
      expect(buttons).toEqual(['Cerrar', 'Cancelar', 'Instalar']);
      expect(
        within(open).getByRole('checkbox', { name: 'No volver a preguntar' }),
      ).not.toBeChecked();
      expect(within(open).queryByRole('list')).toBeNull();
      expect(within(open).getByRole('button', { name: 'Cancelar' })).toHaveFocus();
    },
  );
});

describe('InstallPrompt: «Instalar» (INS-A5)', () => {
  it('con prompt: cierra, abre el diálogo nativo y limpia el prompt al elegir', async () => {
    const { target, store } = setup();
    const { event, choose } = firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    expect(offer()).toBeNull();
    expect(event.prompt).toHaveBeenCalledTimes(1);
    expect(store.get()).not.toBeNull();
    await act(async () => choose());
    // El mismo evento no se puede volver a usar.
    expect(store.get()).toBeNull();
  });

  it('en iPhone/iPad: pasa a los pasos de Safari (APA-A8) con «Listo» enfocado', async () => {
    setup({ ios: true });
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    const steps = screen.getByRole('dialog', { name: 'Instalar en tu iPhone' });
    expect(within(steps).getAllByRole('listitem')).toHaveLength(3);
    expect(within(steps).getByText('Compartir').tagName).toBe('STRONG');
    expect(within(steps).queryByRole('checkbox')).toBeNull();
    expect(within(steps).queryByRole('button', { name: 'Instalar' })).toBeNull();
    expect(within(steps).getByRole('button', { name: 'Listo' })).toHaveFocus();
  });

  it('en un navegador que no instala: pasa a «Abrila en Chrome» con la dirección', async () => {
    setup({ installable: false });
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    const steps = screen.getByRole('dialog', { name: 'Abrila en Chrome' });
    expect(steps).toHaveAccessibleDescription('Este navegador no permite instalar apps.');
    const items = within(steps)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(items).toEqual([
      'Abrí Chrome.',
      `Entrá a ${HOST}.`,
      'Tocá Instalar en el aviso que aparece.',
    ]);
    expect(within(steps).getByText(HOST).tagName).toBe('STRONG');
    expect(within(steps).getByRole('button', { name: 'Listo' })).toHaveFocus();
  });
});

const dialogs = () => screen.queryAllByRole('dialog');

/** Cada salida del diálogo (INS-A6), desde la oferta o desde los pasos. */
const EXITS: Record<string, () => Promise<void>> = {
  Cancelar: () => userEvent.click(screen.getByRole('button', { name: 'Cancelar' })),
  Cerrar: () => userEvent.click(screen.getByRole('button', { name: 'Cerrar' })),
  Escape: async () => act(() => pressEscape(screen.getByRole('dialog') as HTMLDialogElement)),
  'Instalar → Listo': async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Listo' }));
  },
  'Instalar → Escape': async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    act(() => pressEscape(screen.getByRole('dialog') as HTMLDialogElement));
  },
};

describe('InstallPrompt: salidas y «No volver a preguntar» (INS-A6, INS-A7)', () => {
  it.each(Object.keys(EXITS))(
    '«%s» cierra sin guardar nada con la casilla sin marcar',
    async (exit) => {
      setup({ ios: true });
      await EXITS[exit]?.();
      expect(dialogs()).toEqual([]);
      expect(localStorage.getItem(KEY)).toBeNull();
    },
  );

  it.each(Object.keys(EXITS))('«%s» con la casilla marcada la guarda', async (exit) => {
    setup({ installable: false });
    await userEvent.click(screen.getByRole('checkbox', { name: 'No volver a preguntar' }));
    await EXITS[exit]?.();
    expect(dialogs()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBe('1');
  });

  it('«Instalar» con prompt y la casilla marcada también la guarda', async () => {
    const { target } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('checkbox', { name: 'No volver a preguntar' }));
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    expect(localStorage.getItem(KEY)).toBe('1');
  });

  it('cerrar sin instalar no gasta el prompt: el botón del header sigue sirviendo', async () => {
    const { target, store } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(store.get()).not.toBeNull();
  });
});

describe('InstallPrompt: cuándo aparece (INS-A1)', () => {
  it('nunca en la app instalada, aunque haya prompt y sea iOS', () => {
    const { target } = setup({ standalone: true, ios: true });
    firePrompt(target);
    expect(dialogs()).toEqual([]);
  });

  it('en un navegador que instala pero todavía no ofreció, no; al llegar el prompt, sí', () => {
    const { target } = setup();
    expect(dialogs()).toEqual([]);
    firePrompt(target);
    expect(offer()).not.toBeNull();
  });
});

describe('InstallPrompt: una vez por ingreso (INS-A2)', () => {
  it('«Cancelar» no lo silencia: en el siguiente ingreso vuelve', async () => {
    const { view } = setup({ ios: true });
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    view.unmount();
    // Ingreso nuevo = carga nueva de la app = sesión del aviso nueva.
    setup({ ios: true });
    expect(offer()).not.toBeNull();
  });

  it('en el mismo ingreso no vuelve (salir y entrar sin recargar)', () => {
    const { session, view } = setup({ ios: true });
    expect(session.shown).toBe(true);
    view.unmount();
    setup({ ios: true, session });
    expect(dialogs()).toEqual([]);
  });

  it('un segundo prompt en la misma carga no lo reabre', async () => {
    const { target } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('button', { name: 'Instalar' }));
    firePrompt(target);
    expect(dialogs()).toEqual([]);
  });
});

describe('InstallPrompt: «No volver a preguntar» guardado (INS-A3)', () => {
  it('no aparece y no gasta el ingreso', () => {
    localStorage.setItem(KEY, '1');
    const { session } = setup({ ios: true });
    expect(dialogs()).toEqual([]);
    expect(session.shown).toBe(false);
  });

  it('el «Ahora no» viejo de FE-16 no cuenta', () => {
    localStorage.setItem('bv-install-dismissed', String(Date.now()));
    setup({ ios: true });
    expect(offer()).not.toBeNull();
  });
});

describe('InstallPrompt: instalada por otro lado (INS-A8)', () => {
  it('con el diálogo abierto se cierra solo, sin guardar la casilla', async () => {
    const { target } = setup();
    firePrompt(target);
    await userEvent.click(screen.getByRole('checkbox', { name: 'No volver a preguntar' }));
    act(() => {
      target.dispatchEvent(new Event('appinstalled'));
    });
    expect(dialogs()).toEqual([]);
    expect(localStorage.getItem(KEY)).toBeNull();
  });
});
