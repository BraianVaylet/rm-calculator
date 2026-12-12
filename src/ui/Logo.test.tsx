import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BRAND } from '../domain/brand';
import { Logo } from './Logo';

describe('Logo', () => {
  it('es una imagen con el nombre de la marca', () => {
    render(<Logo />);
    const logo = screen.getByRole('img', { name: BRAND.name });
    expect(logo).toHaveClass('bv-logo');
    expect(logo).not.toHaveClass('bv-logo--lg');
  });

  it('lg es el tamaño de auth', () => {
    render(<Logo size="lg" />);
    expect(screen.getByRole('img')).toHaveClass('bv-logo', 'bv-logo--lg');
  });

  it('ata cada parte a su token por clase, sin colores escritos', () => {
    const { container } = render(<Logo />);
    for (const part of ['tile', 'bar', 'plate', 'core']) {
      expect(container.querySelector(`.bv-logo__${part}`)).not.toBeNull();
    }
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('decorativo cuando el nombre ya está escrito al lado', () => {
    const { container } = render(<Logo decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
