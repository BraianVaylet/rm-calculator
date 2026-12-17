import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { splashHtml } from '../build/brandHtml';
import { BRAND } from '../domain/brand';
import { Splash } from './Splash';

describe('Splash', () => {
  it('MEJ-A14: logo y, en dos renglones, la marca y «ES UNA PROMESA»', () => {
    const { container } = render(<Splash />);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
    expect(container.querySelector('.bv-splash .bv-logo')).not.toBeNull();
    const lines = [...container.querySelectorAll('.bv-splash__line')].map((l) => l.textContent);
    expect(lines).toEqual([BRAND.name, 'ES UNA PROMESA']);
  });

  it('MEJ-A14: es el mismo marcado que se pinta en index.html antes del JavaScript', () => {
    const { container } = render(<Splash />);
    const fromHtml = document.createElement('div');
    fromHtml.innerHTML = splashHtml();
    // Misma estructura y textos: al montar React no hay salto visual.
    const shape = (root: Element) =>
      [...root.querySelectorAll('*')].map((el) => [
        el.tagName.toLowerCase(),
        el.getAttribute('class'),
        el.getAttribute('d'),
        el.children.length === 0 ? el.textContent : null,
      ]);
    expect(shape(fromHtml)).toEqual(shape(container));
  });
});
