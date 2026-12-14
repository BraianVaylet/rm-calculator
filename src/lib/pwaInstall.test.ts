import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createInstallPromptStore,
  installState,
  isInstallSnoozed,
  isIos,
  isStandaloneDisplay,
} from './pwaInstall';

// 007 tech §5: el prompt se captura al arrancar y se guarda hasta usarlo.
function promptEvent() {
  const event = new Event('beforeinstallprompt', { cancelable: true });
  return Object.assign(event, {
    prompt: vi.fn(async () => {}),
    userChoice: Promise.resolve({ outcome: 'accepted' as const }),
  });
}

describe('createInstallPromptStore', () => {
  it('beforeinstallprompt: frena el mini-infobar, lo guarda y avisa', () => {
    const target = new EventTarget() as Window;
    const store = createInstallPromptStore(target);
    const listener = vi.fn();
    store.subscribe(listener);
    expect(store.get()).toBeNull();
    const event = promptEvent();
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(store.get()).toBe(event);
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('appinstalled y clear lo vacían y avisan', () => {
    const target = new EventTarget() as Window;
    const store = createInstallPromptStore(target);
    const listener = vi.fn();
    const off = store.subscribe(listener);
    target.dispatchEvent(promptEvent());
    target.dispatchEvent(new Event('appinstalled'));
    expect(store.get()).toBeNull();
    target.dispatchEvent(promptEvent());
    store.clear();
    expect(store.get()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(4);
    off();
    target.dispatchEvent(promptEvent());
    expect(listener).toHaveBeenCalledTimes(4);
  });
});

const IPHONE =
  'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const IPAD_OLD =
  'Mozilla/5.0 (iPad; CPU OS 12_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/12.0 Mobile/15E148 Safari/604.1';
const MAC =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
const ANDROID =
  'Mozilla/5.0 (Linux; Android 15; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Mobile Safari/537.36';

describe('isIos', () => {
  it.each([
    ['iPhone', IPHONE, 5, true],
    ['iPad viejo', IPAD_OLD, 5, true],
    ['iPadOS 13+ (se presenta como Mac táctil)', MAC, 5, true],
    ['Mac sin pantalla táctil', MAC, 0, false],
    // Un Mac con trackpad o tableta puede reportar 1 punto; el iPad reporta 5.
    ['Mac con un solo punto táctil', MAC, 1, false],
    ['Android', ANDROID, 5, false],
  ])('%s', (_name, ua, touch, expected) => {
    expect(isIos(ua, touch)).toBe(expected);
  });
});

const matchMediaReturning = (matches: boolean) =>
  vi.fn((query: string) => ({ matches, media: query }) as MediaQueryList);

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('isStandaloneDisplay (001 spec: Google por redirect en la app instalada)', () => {
  it('true con display-mode standalone', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(true));
    expect(isStandaloneDisplay()).toBe(true);
    expect(window.matchMedia).toHaveBeenCalledWith('(display-mode: standalone)');
  });

  it('true en Safari de iOS instalado (navigator.standalone)', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(false));
    vi.stubGlobal('navigator', { ...navigator, standalone: true });
    expect(isStandaloneDisplay()).toBe(true);
  });

  it('sin matchMedia (webview viejo) no rompe: false', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(isStandaloneDisplay()).toBe(false);
  });

  it('false en una pestaña del navegador', () => {
    vi.stubGlobal('matchMedia', matchMediaReturning(false));
    expect(isStandaloneDisplay()).toBe(false);
  });
});

// APA-A12 (007 tech §5.2): estadoDeInstalacion, en ese orden de prioridad.
describe('installState (APA-A12)', () => {
  it.each([
    [{ standalone: true, hasPrompt: true, ios: true }, 'installed'],
    [{ standalone: false, hasPrompt: true, ios: true }, 'can-install'],
    [{ standalone: false, hasPrompt: false, ios: true }, 'instructions'],
    [{ standalone: false, hasPrompt: false, ios: false }, 'none'],
  ] as const)('%o → %s', (input, expected) => {
    expect(installState(input)).toBe(expected);
  });
});

describe('isInstallSnoozed (APA-A12: «Ahora no» silencia 7 días)', () => {
  const day = 86_400_000;
  const now = Date.UTC(2026, 11, 14, 12);

  it.each([
    ['sin marca', null, false],
    ['hace 6 días', String(now - 6 * day), true],
    ['hace 7 días menos 1 ms', String(now - 7 * day + 1), true],
    ['hace 7 días justos', String(now - 7 * day), false],
    ['hace 8 días', String(now - 8 * day), false],
    ['valor inválido', 'mañana', false],
    ['vacío', '', false],
    ['con decimales', `${now - 6 * day}.5`, false],
    ['con espacios', ` ${now - 6 * day}`, false],
    ['en el futuro (reloj atrasado)', String(now + day), false],
  ])('%s → %s', (_label, raw, expected) => {
    expect(isInstallSnoozed(raw, now)).toBe(expected);
  });
});
