import { createLocalSnapshot, createMemoryStorage } from '../data/localSnapshot';
import { createPendingTracker } from '../data/pendingTracker';
import type { AuthService, AuthUser, RegisterWithEmailInput } from '../data/ports';
import type { Repositories } from '../data/RepositoriesContext';
import { trackAccountWrites, trackCatalogWrites, trackWrites } from '../data/trackWrites';
import { MemoryBackend } from './memoryRepositories';

export function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    uid: 'u1',
    email: 'atleta@example.com',
    emailVerified: true,
    displayName: null,
    provider: 'password',
    ...overrides,
  };
}

/**
 * AuthService en memoria. Arranca sin resolver la sesión (como Firebase antes
 * del primer onAuthStateChanged) salvo que se pase un estado inicial; `emit`
 * simula un cambio de sesión.
 */
export class FakeAuthService implements AuthService {
  private user: AuthUser | null | undefined;
  private listeners = new Set<(user: AuthUser | null) => void>();

  constructor(initial?: AuthUser | null) {
    this.user = initial;
  }

  get listenerCount() {
    return this.listeners.size;
  }

  emit(user: AuthUser | null) {
    this.user = user;
    for (const listener of this.listeners) listener(user);
  }

  onChange(callback: (user: AuthUser | null) => void) {
    this.listeners.add(callback);
    if (this.user !== undefined) callback(this.user);
    return () => {
      this.listeners.delete(callback);
    };
  }

  async registerWithEmail({ email, alias }: RegisterWithEmailInput) {
    const user = makeUser({ email, emailVerified: false, displayName: alias });
    this.emit(user);
    return user;
  }

  async signInWithEmail(email: string) {
    const user = makeUser({ email });
    this.emit(user);
    return user;
  }

  async signInWithGoogle(): Promise<AuthUser | null> {
    const user = makeUser({ displayName: 'Atleta' });
    this.emit(user);
    return user;
  }

  /** Lo que devuelve `completeGoogleRedirect`: usuario, null o un error a rechazar. */
  redirectResult: AuthUser | null | Error = null;

  async completeGoogleRedirect() {
    if (this.redirectResult instanceof Error) throw this.redirectResult;
    if (this.redirectResult) this.emit(this.redirectResult);
    return this.redirectResult;
  }

  async sendPasswordReset() {}

  async reauthenticate(_password?: string) {}

  async signOut() {
    this.emit(null);
  }

  async deleteAccount() {
    this.emit(null);
  }
}

/** Repositorios de test: auth fake y datos en memoria compartiendo un backend. */
export function fakeRepositories(auth: AuthService = new FakeAuthService(null)) {
  const backend = new MemoryBackend();
  const pending = createPendingTracker();
  const repositories: Repositories = {
    auth,
    account: trackAccountWrites(backend.account, pending),
    access: backend.access,
    exercises: (uid) => trackWrites(backend.exercisesFor(uid), pending),
    catalog: trackCatalogWrites(backend.catalog, pending),
    athletes: backend.athletes,
    pending,
    // En memoria y vacía en cada test; los ejercicios no se envuelven (lo prueba localSnapshot.test).
    snapshot: createLocalSnapshot(createMemoryStorage()),
  };
  return { repositories, backend };
}
