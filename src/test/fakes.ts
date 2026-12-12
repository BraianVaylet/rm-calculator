import { createPendingTracker } from '../data/pendingTracker';
import type { AuthService, AuthUser, RegisterWithEmailInput } from '../data/ports';
import type { Repositories } from '../data/RepositoriesContext';
import { trackWrites } from '../data/trackWrites';
import { MemoryBackend } from './memoryRepositories';

export function makeUser(overrides: Partial<AuthUser> = {}): AuthUser {
  return {
    uid: 'u1',
    email: 'atleta@example.com',
    emailVerified: true,
    displayName: null,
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

  async registerWithEmail({ email }: RegisterWithEmailInput) {
    const user = makeUser({ email, emailVerified: false });
    this.emit(user);
    return user;
  }

  async signInWithEmail(email: string) {
    const user = makeUser({ email });
    this.emit(user);
    return user;
  }

  async signInWithGoogle() {
    const user = makeUser({ displayName: 'Atleta' });
    this.emit(user);
    return user;
  }

  async sendPasswordReset() {}

  async reauthenticate() {}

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
    account: backend.account,
    exercises: (uid) => trackWrites(backend.exercisesFor(uid), pending),
    pending,
  };
  return { repositories, backend };
}
