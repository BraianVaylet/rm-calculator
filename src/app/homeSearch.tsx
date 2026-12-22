import { createContext, type ReactNode, useContext, useState } from 'react';

type HomeSearch = [query: string, setQuery: (query: string) => void];

const HomeSearchContext = createContext<HomeSearch | null>(null);

/**
 * Búsqueda del inicio mientras la app está abierta (USO-A17). Vive en memoria y adentro de
 * las rutas con sesión: cerrar la app o la sesión la olvida.
 */
export function HomeSearchProvider({ children }: { children: ReactNode }) {
  const search = useState('');
  return <HomeSearchContext value={search}>{children}</HomeSearchContext>;
}

/** Sin el proveedor (tests de una pantalla), la búsqueda es de la pantalla. */
export function useHomeSearch(): HomeSearch {
  const own = useState('');
  return useContext(HomeSearchContext) ?? own;
}
