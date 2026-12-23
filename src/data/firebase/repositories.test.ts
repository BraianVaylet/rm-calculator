import { describe, expect, it, vi } from 'vitest';
import type { FirebaseServices } from './app';
import { createFirebaseRepositories } from './repositories';

// 002 plan, decisión 8: el "reset equivalente" de 002 tech §1.4 incluye el tracker.
describe('createFirebaseRepositories: limpiar datos locales vacía el tracker', () => {
  function setup() {
    const services = {
      auth: { currentUser: { uid: 'u1' }, signOut: vi.fn(async () => {}) },
      clearLocalData: vi.fn(async () => {}),
    } as unknown as FirebaseServices;
    const repos = createFirebaseRepositories(services);
    repos.pending.track(new Promise<void>(() => {}));
    return { repos, services };
  }

  // signOut y deleteAccount comparten el mismo clearLocalData de la composición.
  it('tras signOut', async () => {
    const { repos, services } = setup();
    await repos.auth.signOut();
    expect(services.clearLocalData).toHaveBeenCalled();
    expect(repos.pending.count()).toBe(0);
  });

  it('MEJ-A8: tras signOut no queda la copia local de la sesión', async () => {
    const { repos } = setup();
    repos.snapshot.writeSession({
      uid: 'u1',
      email: null,
      emailVerified: false,
      displayName: null,
      provider: 'password',
      alias: 'Ana',
      isAdmin: false,
      accountCreatedAt: null,
    });
    await repos.auth.signOut();
    expect(repos.snapshot.readSession()).toBeNull();
  });

  it('LEC-A11: tras signOut no quedan las copias del catálogo ni de los historiales', async () => {
    const { repos } = setup();
    const entry = {
      id: 'r1',
      rmKg: 80,
      reps: null,
      date: '2026-12-01',
      comment: null,
      createdAt: 1,
    };
    repos.snapshot.writeCatalog({ items: [], version: '1.0', fullAt: 1 });
    repos.snapshot.writeHistory('u1', 'snatch', {
      version: '1.0',
      entries: [{ ...entry, series: [] }],
    });
    expect(repos.snapshot.readHistory('u1', 'snatch')).not.toBeNull();
    await repos.auth.signOut();
    expect(repos.snapshot.readCatalog()).toBeNull();
    expect(repos.snapshot.readHistory('u1', 'snatch')).toBeNull();
  });
});
