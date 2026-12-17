// Instalación de la PWA (007 tech §5). Sin React ni Firebase: lo usan la UI
// (botón de instalar) y el adaptador de Auth (Google por redirect instalada).

/** Evento no estándar de Chromium; TypeScript no lo trae. */
export type BeforeInstallPromptEvent = Event & {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
};

export type InstallPromptStore = {
  get(): BeforeInstallPromptEvent | null;
  clear(): void;
  subscribe(listener: () => void): () => void;
};

export function createInstallPromptStore(target: Window): InstallPromptStore {
  let deferred: BeforeInstallPromptEvent | null = null;
  const listeners = new Set<() => void>();
  const set = (value: BeforeInstallPromptEvent | null) => {
    deferred = value;
    for (const listener of listeners) listener();
  };

  target.addEventListener('beforeinstallprompt', (event) => {
    // Sin esto Chrome muestra su propio mini-infobar; el botón del header lo reemplaza.
    event.preventDefault();
    set(event as BeforeInstallPromptEvent);
  });
  target.addEventListener('appinstalled', () => set(null));

  return {
    get: () => deferred,
    clear: () => set(null),
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

/**
 * Instancia de la app, creada al importar el módulo: `beforeinstallprompt` se
 * emite una sola vez y puede llegar antes de que React monte el botón.
 * `main.tsx` importa este módulo antes de renderizar.
 */
export const installPrompt: InstallPromptStore =
  // Los tests de integración corren en Node, sin `window`: ahí nunca hay prompt.
  typeof window === 'undefined'
    ? { get: () => null, clear() {}, subscribe: () => () => {} }
    : createInstallPromptStore(window);

/** La PWA corre instalada: display-mode standalone, o `navigator.standalone` en iOS. */
export function isStandaloneDisplay(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  // `matchMedia` falta en webviews viejos y en jsdom: ahí no se considera instalada.
  return window.matchMedia?.('(display-mode: standalone)').matches === true || iosStandalone;
}

/** iPhone, iPad o iPod; también iPadOS 13+, que se presenta como Mac con pantalla táctil. */
export function isIos(
  userAgent: string = navigator.userAgent,
  maxTouchPoints: number = navigator.maxTouchPoints,
): boolean {
  if (/iPhone|iPad|iPod/.test(userAgent)) return true;
  return /Macintosh/.test(userAgent) && maxTouchPoints > 1;
}

/**
 * INS-A1: el navegador implementa el ofrecimiento de instalación (Chromium). Se
 * detecta la API, no el user agent: Firefox, Safari y los webviews no la tienen.
 */
export function supportsInstallPrompt(win: Window = window): boolean {
  return 'BeforeInstallPromptEvent' in win;
}

/** `estadoDeInstalacion` de 007 tech §5.2 (enmienda 013), en ese orden de prioridad. */
export type InstallState = 'installed' | 'can-install' | 'instructions' | 'open-in-chrome' | 'none';

export function installState({
  standalone,
  hasPrompt,
  ios,
  installable,
}: {
  standalone: boolean;
  hasPrompt: boolean;
  ios: boolean;
  /** `supportsInstallPrompt()`. */
  installable: boolean;
}): InstallState {
  if (standalone) return 'installed';
  if (hasPrompt) return 'can-install';
  if (ios) return 'instructions';
  // Chromium sin prompt: ya instalada o sin criterios cumplidos; pedir Chrome no ayuda.
  if (!installable) return 'open-in-chrome';
  return 'none';
}
