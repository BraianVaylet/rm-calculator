import { beforeEach, describe, expect, it, vi } from 'vitest';
import { initFirebase } from './app';

// MEJ-A6: Auth arranca sin el resolver de popup/redirect. Con `getAuth`, en
// celulares la inicialización espera a cargar el iframe de Google y a buscar un
// resultado de redirect antes de emitir el usuario (plan 012, diagnóstico).
const fa = vi.hoisted(() => ({
  initializeAuth: vi.fn(() => ({ name: 'auth' })),
  getAuth: vi.fn(),
  connectAuthEmulator: vi.fn(),
  indexedDBLocalPersistence: { type: 'indexedDb' },
  browserLocalPersistence: { type: 'local' },
  browserPopupRedirectResolver: { type: 'resolver' },
}));

vi.mock('firebase/auth', () => fa);
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({ name: 'app' })) }));
vi.mock('firebase/app-check', () => ({
  initializeAppCheck: vi.fn(),
  ReCaptchaEnterpriseProvider: class {},
}));
vi.mock('firebase/firestore', () => ({
  initializeFirestore: vi.fn(() => ({})),
  connectFirestoreEmulator: vi.fn(),
  memoryLocalCache: vi.fn(),
  persistentLocalCache: vi.fn(),
  persistentMultipleTabManager: vi.fn(),
  terminate: vi.fn(),
  clearIndexedDbPersistence: vi.fn(),
}));

beforeEach(() => vi.clearAllMocks());

describe('initFirebase (MEJ-A6)', () => {
  it('MEJ-A6: inicializa Auth con persistencia local y sin resolver de popup/redirect', () => {
    initFirebase({ mode: 'emulators', projectId: 'demo-rm-calculator' }, { cache: 'memory' });
    expect(fa.getAuth).not.toHaveBeenCalled();
    expect(fa.initializeAuth).toHaveBeenCalledWith(
      { name: 'app' },
      { persistence: [fa.indexedDBLocalPersistence, fa.browserLocalPersistence] },
    );
  });
});
