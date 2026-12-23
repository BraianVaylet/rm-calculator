import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  announceNewVersion,
  checkForUpdate,
  configureRegisterSW,
  resetRegisterSW,
  updateCalls,
} from '../test/pwaRegisterFake';
import { UpdateRegistration } from './updateRegistration';

// APA-A11 (007 tech §5.1): oferta → instalando → listo → [recarga] → actualizado,
// con fallo a los 8 s. useRegisterSW es el doble del alias de vitest.config.ts.
const OLD = '/assets/index-old.js';
const NEW = '/assets/index-new.js';

function setup({ needRefresh = true, fingerprint = OLD } = {}) {
  configureRegisterSW({ needRefresh });
  const reload = vi.fn();
  const view = render(<UpdateRegistration fingerprint={() => fingerprint} reload={reload} />);
  return { reload, view };
}

const bar = () => screen.queryByRole('status');
const click = (name: string) => fireEvent.click(screen.getByRole('button', { name }));
const advance = (ms: number) =>
  act(() => {
    vi.advanceTimersByTime(ms);
  });

beforeEach(() => {
  vi.useFakeTimers();
  resetRegisterSW();
  sessionStorage.clear();
});
afterEach(() => {
  vi.useRealTimers();
  sessionStorage.clear();
});

describe('UpdateRegistration: oferta (APA-A11)', () => {
  it('sin versión nueva no muestra nada', () => {
    setup({ needRefresh: false });
    expect(bar()).toBeNull();
  });

  it('con versión nueva ofrece actualizar; nunca se actualiza sola', () => {
    setup();
    expect(bar()).toHaveTextContent('Hay una versión nueva de la app.');
    advance(60_000);
    expect(updateCalls).toEqual([]);
  });

  it('no se puede cerrar: «Actualizar» es el único botón y la barra sigue ahí (FE-48)', () => {
    const { view } = setup();
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Actualizar']);
    fireEvent.keyDown(document.body, { key: 'Escape' });
    view.rerender(<UpdateRegistration fingerprint={() => OLD} reload={vi.fn()} />);
    // El SW vuelve a avisar (otra versión, o el chequeo periódico): sigue la misma oferta.
    act(() => announceNewVersion());
    advance(60_000);
    expect(bar()).toHaveTextContent('Hay una versión nueva de la app.');
    expect(updateCalls).toEqual([]);
  });

  it('si la recarga no trajo la versión nueva, la vuelve a ofrecer (FE-48)', () => {
    sessionStorage.setItem('bv-update-from', OLD);
    setup({ fingerprint: OLD });
    expect(bar()).toHaveTextContent('Hay una versión nueva de la app.');
    expect(screen.getByRole('button', { name: 'Actualizar' })).toBeEnabled();
  });
});

describe('UpdateRegistration: volver a la app (APA-A11, FE-63)', () => {
  let visibility: DocumentVisibilityState = 'visible';
  const goTo = (state: DocumentVisibilityState) => {
    visibility = state;
    document.dispatchEvent(new Event('visibilitychange'));
  };
  // jsdom no trae service worker. `controller` es el que maneja esta página, si hay.
  const controlledBy = (controller: object | null) =>
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { controller },
      configurable: true,
    });
  beforeEach(() => {
    visibility = 'visible';
    vi.spyOn(document, 'visibilityState', 'get').mockImplementation(() => visibility);
    controlledBy({});
  });
  afterEach(() => {
    vi.restoreAllMocks();
    Reflect.deleteProperty(navigator, 'serviceWorker');
  });

  it('busca una versión nueva cada vez que se vuelve, y solo entonces', () => {
    setup({ needRefresh: false });
    advance(60 * 60_000);
    window.dispatchEvent(new Event('online'));
    goTo('hidden');
    expect(checkForUpdate).not.toHaveBeenCalled();
    goTo('visible');
    expect(checkForUpdate).toHaveBeenCalledTimes(1);
    goTo('hidden');
    goTo('visible');
    expect(checkForUpdate).toHaveBeenCalledTimes(2);
  });

  it('en la primera visita no busca: sin nada esperando, «Actualizar» fallaría', () => {
    controlledBy(null);
    setup({ needRefresh: false });
    goTo('visible');
    expect(checkForUpdate).not.toHaveBeenCalled();
  });

  it('sin señal no muestra nada ni deja un error suelto', async () => {
    const unhandled = vi.fn();
    process.on('unhandledRejection', unhandled);
    checkForUpdate.mockRejectedValue(new TypeError('Failed to fetch'));
    setup({ needRefresh: false });
    goTo('visible');
    vi.useRealTimers();
    await new Promise((resolve) => setTimeout(resolve, 0));
    process.off('unhandledRejection', unhandled);
    expect(checkForUpdate).toHaveBeenCalledTimes(1);
    expect(unhandled).not.toHaveBeenCalled();
    expect(bar()).toBeNull();
  });
});

describe('UpdateRegistration: actualizar (APA-A11)', () => {
  it('llena la barra en 2,5 s, guarda la huella y pide activar y recargar una vez', () => {
    setup();
    click('Actualizar');
    const progress = () => screen.getByRole('progressbar').getAttribute('aria-valuenow');
    expect(bar()).toHaveTextContent('Instalando la versión nueva…');
    expect(progress()).toBe('0');
    advance(1200);
    expect(progress()).toBe('85');
    expect(updateCalls).toEqual([]);
    // Pasando de largo los 2,5 s en un solo salto: la recarga se pide una sola vez.
    advance(1500);
    expect(progress()).toBe('100');
    expect(bar()).toHaveTextContent('Listo. Reiniciando…');
    expect(sessionStorage.getItem('bv-update-from')).toBe(OLD);
    expect(updateCalls).toEqual([true]);
  });

  it('si la recarga no llega en 8 s, «No se pudo terminar» y «Reintentar» recarga', () => {
    const { reload } = setup();
    click('Actualizar');
    advance(2500);
    advance(7999);
    expect(bar()).toHaveTextContent('Listo. Reiniciando…');
    advance(1);
    expect(bar()).toHaveTextContent('No se pudo terminar la actualización.');
    expect(reload).not.toHaveBeenCalled();
    click('Reintentar');
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('en fallo ya no muestra la barra de progreso', () => {
    setup();
    click('Actualizar');
    advance(2500);
    advance(8000);
    expect(bar()).toHaveTextContent('No se pudo terminar');
    expect(screen.queryByRole('progressbar')).toBeNull();
  });
});

describe('UpdateRegistration: al volver de la recarga (APA-A11)', () => {
  it('con otra huella confirma «App actualizada.» 5 s y consume la marca', () => {
    sessionStorage.setItem('bv-update-from', OLD);
    setup({ needRefresh: false, fingerprint: NEW });
    expect(bar()).toHaveTextContent('App actualizada. Ya tenés la versión nueva.');
    expect(sessionStorage.getItem('bv-update-from')).toBeNull();
    advance(4999);
    expect(bar()).not.toBeNull();
    advance(1);
    expect(bar()).toBeNull();
  });

  it('con la misma huella no dice «actualizada» (la recarga no trajo nada nuevo)', () => {
    sessionStorage.setItem('bv-update-from', OLD);
    setup({ needRefresh: false, fingerprint: OLD });
    expect(bar()).toBeNull();
    expect(sessionStorage.getItem('bv-update-from')).toBeNull();
  });

  it('sin marca, nada', () => {
    setup({ needRefresh: false, fingerprint: NEW });
    expect(bar()).toBeNull();
  });
});
