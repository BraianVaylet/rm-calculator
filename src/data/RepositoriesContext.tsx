import { createContext, type ReactNode, useContext } from 'react';
import type { LocalSnapshot } from './localSnapshot';
import type { PendingTracker } from './pendingTracker';
import type {
  AccessRepository,
  AccountRepository,
  AthletesRepository,
  AuthService,
  CatalogRepository,
  ExercisesRepository,
} from './ports';

// Inyección de implementaciones: reales en la app, fakes en tests (000 tech §1).
export type Repositories = {
  auth: AuthService;
  account: AccountRepository;
  /** Código de acceso del box (spec 016). */
  access: AccessRepository;
  /** Los ejercicios son del usuario con sesión: la UI pide el repositorio con su uid. */
  exercises: (uid: string) => ExercisesRepository;
  /** Catálogo del profe (009): uno solo para toda la app. */
  catalog: CatalogRepository;
  /** Estadísticas de los atletas, solo para el profe (MEJ-A10). */
  athletes: AthletesRepository;
  /** Escrituras sin confirmar de toda la app (006 tech §3). */
  pending: PendingTracker;
  /** Copia local de la sesión y de lo último visto, para entrar al instante (MEJ-A7). */
  snapshot: LocalSnapshot;
};

const RepositoriesContext = createContext<Repositories | null>(null);

export function RepositoriesProvider({
  value,
  children,
}: {
  value: Repositories;
  children: ReactNode;
}) {
  return <RepositoriesContext value={value}>{children}</RepositoriesContext>;
}

export function useRepositories(): Repositories {
  const value = useContext(RepositoriesContext);
  if (!value) throw new Error('useRepositories necesita un RepositoriesProvider arriba');
  return value;
}
