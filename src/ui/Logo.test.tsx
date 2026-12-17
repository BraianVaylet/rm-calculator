import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BRAND, LOGO } from '../domain/brand';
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

  it('MEJ-A13: son los dedos cruzados, en contorno y sin acento', () => {
    const { container } = render(<Logo />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', LOGO.viewBox);
    const hand = container.querySelector('.bv-logo__hand');
    expect(hand).toHaveAttribute('transform', LOGO.transform);
    expect(
      [...container.querySelectorAll('.bv-logo__hand path')].map((p) => p.getAttribute('d')),
    ).toEqual([...LOGO.paths]);
    // Ni mancuerna ni discos de acento: el trazo es `ink` sobre `base` (dos versiones por tema).
    for (const old of ['tile', 'bar', 'plate', 'core']) {
      expect(container.querySelector(`.bv-logo__${old}`)).toBeNull();
    }
    expect(container.innerHTML).not.toMatch(/#[0-9a-f]{3,8}\b/i);
  });

  it('decorativo cuando el nombre ya está escrito al lado', () => {
    const { container } = render(<Logo decorative />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
  });
});
