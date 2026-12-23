import { deleteApp } from 'firebase/app';
import { createUserWithEmailAndPassword, signOut } from 'firebase/auth';
import { disableNetwork, enableNetwork } from 'firebase/firestore';
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initFirebase } from '../../src/data/firebase/app';
import { createCatalogRepository } from '../../src/data/firebase/catalogRepository';
import { type CatalogSource, createCatalogSource } from '../../src/data/firebase/catalogSource';
import { DEMO_PROJECT_ID } from '../../src/data/firebase/config';
import {
  type CatalogRecord,
  createLocalSnapshot,
  createMemoryStorage,
  type LocalSnapshot,
} from '../../src/data/localSnapshot';
import type { Unsubscribe } from '../../src/data/ports';
import { nextEmission } from '../../src/test/contracts/dataContract';
import { emulatorAdmin } from './emulatorAdmin';

// DATA-22: el catálogo se guarda en el dispositivo y se pide solo lo que cambió. El
// emulador no cuenta lecturas: se cambia un ítem sin tocar `updatedAt`, algo que la app
// nunca hace, y si el cambio no se ve es que no se volvió a leer.
const services = initFirebase(
  { mode: 'emulators', projectId: DEMO_PROJECT_ID },
  { cache: 'memory' },
);
const { clearFirestore, markAdmin, putCatalogItem, patchSilently, publishCode } =
  emulatorAdmin(services);

const DAY = 24 * 60 * 60 * 1000;
let copies: LocalSnapshot;
let source: CatalogSource;
let keepAlive: Unsubscribe[] = [];

const item = (id: string, name: string, deleted = false) => ({
  id,
  name,
  gimnastico: false,
  observacion: null,
  deleted,
});
const names = (records: readonly CatalogRecord[]) => records.map((r) => r.name).sort();

/** Un ingreso: abre la lista, espera a que la copia quede al día y la cierra. */
async function visit(expected: string[], from = source) {
  const { value } = await nextEmission<CatalogRecord[]>(
    (d, e) => from.watch(d, e),
    (records) => JSON.stringify(names(records)) === JSON.stringify([...expected].sort()),
  );
  await expect.poll(() => names(copies.readCatalog()?.items ?? [])).toEqual([...expected].sort());
  return value;
}

/** Lo que muestra la lista después de darle tiempo a cualquier lectura. */
async function settled(from = source) {
  let last: CatalogRecord[] = [];
  const off = from.watch(
    (records) => {
      last = records;
    },
    () => {},
  );
  await new Promise((r) => setTimeout(r, 400));
  off();
  return names(last);
}

beforeEach(async () => {
  await signOut(services.auth);
  await clearFirestore();
  const email = `profe-${crypto.randomUUID()}@example.com`;
  const { user } = await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
  await markAdmin(user.uid);
  copies = createLocalSnapshot(createMemoryStorage());
  source = createCatalogSource(services, copies);
  await putCatalogItem(item('snatch', 'Snatch'));
  await putCatalogItem(item('clean', 'Clean'));
});

afterEach(async () => {
  for (const off of keepAlive) off();
  keepAlive = [];
  await enableNetwork(services.db);
});

afterAll(async () => {
  await clearFirestore();
  await deleteApp(services.app);
});

describe('catálogo: solo lo que cambió (spec 017)', () => {
  it('LEC-A7: lo que no cambió no se vuelve a leer', async () => {
    await visit(['Snatch', 'Clean']);
    await patchSilently('catalog/snatch', { name: { stringValue: 'Leído de nuevo' } });
    expect(await settled()).toEqual(['Clean', 'Snatch']);
  });

  it('LEC-A7: alta, edición y borrado del profe llegan en el siguiente ingreso', async () => {
    await visit(['Snatch', 'Clean']);
    await putCatalogItem(item('clean', 'Clean & Jerk'));
    await putCatalogItem(item('row', 'Row'));
    await putCatalogItem(item('snatch', 'Snatch', true));
    const records = await visit(['Snatch', 'Clean & Jerk', 'Row']);
    expect(records.find((r) => r.id === 'snatch')?.deleted).toBe(true);

    // Y quedan guardados: en el ingreso siguiente ya no se piden.
    await patchSilently('catalog/row', { name: { stringValue: 'Leído de nuevo' } });
    expect(await settled()).toEqual(['Clean & Jerk', 'Row', 'Snatch']);
  });

  it('LEC-A7: con la app abierta, el cambio llega en el momento', async () => {
    await visit(['Snatch', 'Clean']);
    const changed = nextEmission<CatalogRecord[]>(
      (d, e) => source.watch(d, e),
      (records) => names(records).includes('Row'),
    );
    await putCatalogItem(item('row', 'Row'));
    expect(names((await changed).value)).toEqual(['Clean', 'Row', 'Snatch']);
  });

  it('LEC-A7: sin copia (dispositivo nuevo o sesión cerrada) se lee completo', async () => {
    await visit(['Snatch', 'Clean']);
    await patchSilently('catalog/snatch', { name: { stringValue: 'Leído de nuevo' } });
    copies.clear();
    expect(await settled()).toEqual(['Clean', 'Leído de nuevo']);
  });

  it('LEC-A7: a los 30 días se lee completo, y antes no', async () => {
    await visit(['Snatch', 'Clean']);
    await patchSilently('catalog/snatch', { name: { stringValue: 'Leído de nuevo' } });
    const later = (days: number) =>
      createCatalogSource(services, copies, () => Date.now() + days * DAY);
    expect(await settled(later(29))).toEqual(['Clean', 'Snatch']);
    expect(await settled(later(30))).toEqual(['Clean', 'Leído de nuevo']);
  });

  it('LEC-A7: sin señal muestra lo guardado', async () => {
    await visit(['Snatch', 'Clean']);
    await disableNetwork(services.db);
    expect(await settled()).toEqual(['Clean', 'Snatch']);
  });

  it('fetch trae lo que cambió y deja la copia al día; sin señal rechaza con NETWORK', async () => {
    await visit(['Snatch', 'Clean']);
    await patchSilently('catalog/snatch', { name: { stringValue: 'Leído de nuevo' } });
    await putCatalogItem(item('row', 'Row'));
    expect(names(await source.fetch())).toEqual(['Clean', 'Row', 'Snatch']);
    expect(names(copies.readCatalog()?.items ?? [])).toEqual(['Clean', 'Row', 'Snatch']);
    await disableNetwork(services.db);
    await expect(source.fetch()).rejects.toMatchObject({ code: 'NETWORK' });
  });
});

describe('catálogo: lo que el profe cambia sin señal (spec 017)', () => {
  it('LEC-A8: se ve al instante como pendiente, no se guarda en la copia y después llega', async () => {
    const catalog = createCatalogRepository(services, source);
    await visit(['Snatch', 'Clean']);
    // Con la lista abierta: lo que cambió hoy está en la caché del dispositivo.
    await putCatalogItem(item('clean', 'Clean'));
    keepAlive.push(
      source.watch(
        () => {},
        () => {},
      ),
    );
    await new Promise((r) => setTimeout(r, 300));
    await disableNetwork(services.db);

    const { synced: renamed } = await catalog.update('clean', { name: 'Clean & Jerk' });
    const { synced: created } = await catalog.create({
      name: 'Row',
      gimnastico: false,
      observacion: null,
    });
    const { meta } = await nextEmission<CatalogRecord[]>(
      (d, e) => source.watch(d, e),
      (records) => names(records).join() === 'Clean & Jerk,Row,Snatch',
    );
    expect(meta.pending).toBe(true);
    expect(names(copies.readCatalog()?.items ?? [])).toEqual(['Clean', 'Snatch']);

    await enableNetwork(services.db);
    await Promise.all([renamed, created]);
    const confirmed = await nextEmission<CatalogRecord[]>(
      (d, e) => source.watch(d, e),
      (records, m) => records.length === 3 && !m.pending,
    );
    expect(names(confirmed.value)).toEqual(['Clean & Jerk', 'Row', 'Snatch']);
    await expect
      .poll(() => names(copies.readCatalog()?.items ?? []))
      .toEqual(['Clean & Jerk', 'Row', 'Snatch']);
  });

  it('LEC-A8: si el servidor rechaza el cambio, el ítem vuelve a como estaba', async () => {
    await visit(['Snatch', 'Clean']);
    await signOut(services.auth);
    const email = `atleta-${crypto.randomUUID()}@example.com`;
    await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
    const { synced } = await createCatalogRepository(services, source).create({
      name: 'Intruso',
      gimnastico: false,
      observacion: null,
    });
    await expect(synced).rejects.toMatchObject({ code: 'SYNC_FAILED' });
    expect(await settled()).toEqual(['Clean', 'Snatch']);
    expect(names(copies.readCatalog()?.items ?? [])).toEqual(['Clean', 'Snatch']);
  });
});

describe('catálogo sin el código de acceso vigente (spec 016)', () => {
  /** La sesión pasa a ser la de un atleta que no cargó el código. */
  async function asLockedOut() {
    await signOut(services.auth);
    const email = `atleta-${crypto.randomUUID()}@example.com`;
    await createUserWithEmailAndPassword(services.auth, email, 'secreto-123');
    await publishCode('ABC23D');
  }

  it('ACC-A8: con algo guardado se sigue viendo, sin error', async () => {
    await visit(['Snatch', 'Clean']);
    await asLockedOut();
    const onError = vi.fn();
    const seen: string[][] = [];
    keepAlive.push(source.watch((records) => seen.push(names(records)), onError));
    await new Promise((r) => setTimeout(r, 400));
    expect(seen.at(-1)).toEqual(['Clean', 'Snatch']);
    expect(onError).not.toHaveBeenCalled();
    expect(await source.get('snatch')).toMatchObject({ name: 'Snatch' });
  });

  it('ACC-A8: vale también lo guardado hace más de 30 días', async () => {
    await visit(['Snatch', 'Clean']);
    await asLockedOut();
    const later = createCatalogSource(services, copies, () => Date.now() + 40 * DAY);
    expect(await settled(later)).toEqual(['Clean', 'Snatch']);
    expect(await later.get('snatch')).toMatchObject({ name: 'Snatch' });
  });

  it('ACC-A8: sin nada guardado dice que falta el código, no «error inesperado»', async () => {
    await asLockedOut();
    await expect(nextEmission<CatalogRecord[]>((d, e) => source.watch(d, e))).rejects.toMatchObject(
      { code: 'ACCESS_REQUIRED' },
    );
    await expect(source.get('snatch')).rejects.toMatchObject({ code: 'ACCESS_REQUIRED' });
  });
});
