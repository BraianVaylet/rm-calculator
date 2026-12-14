import { StrictMode, useState } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { type Repositories, RepositoriesProvider } from '../data/RepositoriesContext';
import { routes } from './router';
import { SessionProvider } from './session';
import { ThemeProvider } from './theme';
import { UpdateRegistration } from './updateRegistration';

// Raíz de la app: implementaciones inyectadas desde main.tsx (fakes en tests).
export function App({ repositories }: { repositories: Repositories }) {
  // Un router por montaje: en tests cada render arranca limpio.
  const [router] = useState(() => createBrowserRouter(routes));
  return (
    <StrictMode>
      <RepositoriesProvider value={repositories}>
        <SessionProvider>
          <ThemeProvider>
            <RouterProvider router={router} />
            {/* Fuera del router: la versión nueva se ofrece en cualquier pantalla (APA-A11). */}
            <UpdateRegistration />
          </ThemeProvider>
        </SessionProvider>
      </RepositoriesProvider>
    </StrictMode>
  );
}
