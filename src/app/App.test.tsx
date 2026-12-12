import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { FakeAuthService, makeUser } from '../test/fakes';
import { App } from './App';

afterEach(() => {
  window.history.replaceState(null, '', '/');
});

describe('App', () => {
  it('sin sesión arranca en el login con la marca', async () => {
    render(<App repositories={{ auth: new FakeAuthService(null) }} />);
    expect(await screen.findByRole('img', { name: BRAND.name })).toBeInTheDocument();
    expect(window.location.pathname).toBe('/login');
  });

  it('con sesión muestra el header con la marca que lleva al inicio', async () => {
    render(<App repositories={{ auth: new FakeAuthService(makeUser()) }} />);
    expect(await screen.findByRole('link', { name: BRAND.name })).toHaveAttribute('href', '/');
  });
});
