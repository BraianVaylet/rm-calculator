import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { FakeAuthService, fakeRepositories, makeUser } from '../test/fakes';
import { App } from './App';

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('sin sesión arranca en el login con la marca', async () => {
    render(<App repositories={fakeRepositories(new FakeAuthService(null)).repositories} />);
    expect(await screen.findByRole('img', { name: BRAND.name })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('con sesión muestra el header con la marca que lleva al inicio', async () => {
    render(<App repositories={fakeRepositories(new FakeAuthService(makeUser())).repositories} />);
    expect(await screen.findByRole('link', { name: BRAND.name })).toHaveAttribute('href', '/');
  });
});
