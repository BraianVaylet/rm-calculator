import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter } from 'react-router';
import { SessionProvider } from '../app/session';
import { RepositoriesProvider } from '../data/RepositoriesContext';
import { FakeAuthService, fakeRepositories } from './fakes';

/** Monta una pantalla de identidad con sesión, repositorios fake y router en memoria. */
export function renderAuthPage(page: ReactElement, auth = new FakeAuthService(null)) {
  const { repositories, backend } = fakeRepositories(auth);
  const view = render(
    <RepositoriesProvider value={repositories}>
      <SessionProvider>
        <MemoryRouter>{page}</MemoryRouter>
      </SessionProvider>
    </RepositoriesProvider>,
  );
  return { ...view, auth, repositories, backend };
}
