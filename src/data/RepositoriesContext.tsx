import { createContext, type ReactNode, useContext } from 'react';
import type { AuthService } from './ports';

// Inyección de implementaciones: reales en la app, fakes en tests (000 tech §1).
export type Repositories = {
  auth: AuthService;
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
