import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { configureRegisterSW, resetRegisterSW } from '../test/pwaRegisterFake';
import { App } from './App';

afterEach(() => {
  window.history.replaceState(null, '', '/');
  resetRegisterSW();
});

describe('App', () => {
  it('sin sesión arranca en el login con la marca', async () => {
    render(<App repositories={fakeRepositories(new FakeAuthService(null)).repositories} />);
    // MEJ-A15: en auth la marca es el nombre escrito debajo del logo.
    expect(await screen.findByText(BRAND.name, { selector: '.bv-auth__name' })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('con sesión muestra el header con la marca que lleva al inicio', async () => {
    render(<App repositories={fakeRepositories(new FakeAuthService(makeUser())).repositories} />);
    expect(await screen.findByRole('link', { name: BRAND.name })).toHaveAttribute('href', '/');
  });

  // APA-A11: el aviso está conectado al service worker, con o sin sesión.
  it('con una versión nueva esperando, ofrece actualizar desde el login', async () => {
    configureRegisterSW({ needRefresh: true });
    render(<App repositories={fakeRepositories(new FakeAuthService(null)).repositories} />);
    expect(await screen.findByRole('status')).toHaveTextContent('Hay una versión nueva de la app.');
  });
});
