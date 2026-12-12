import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { App } from './App';

describe('App', () => {
  it('muestra el nombre del producto como título principal', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: BRAND.name })).toBeInTheDocument();
  });
});
