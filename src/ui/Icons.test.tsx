import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ICON_NAMES, Icon, type IconName } from './Icons';

// Los SVG de design-system/assets/Icons son la copia de referencia (con la tinta
// escrita); en el código van inline con currentColor. Este test cuida que el
// dibujo sea el mismo.
const references = import.meta.glob<string>('../../design-system/assets/Icons/*.svg', {
  query: '?raw',
  import: 'default',
  eager: true,
});

function shapes(svg: Element) {
  return [...svg.children].map((el) => {
    const attrs = Object.fromEntries(
      [...el.attributes]
        // La referencia escribe la tinta (#0a0a0a); el componente usa currentColor.
        .filter((a) => !(a.name === 'fill' && a.value !== 'none'))
        .map((a) => [a.name, a.value]),
    );
    return { tag: el.tagName.toLowerCase(), attrs };
  });
}

function referenceSvg(name: IconName) {
  const raw = references[`../../design-system/assets/Icons/${name}.svg`];
  if (!raw) throw new Error(`Falta la referencia de ${name}`);
  const svg = new DOMParser().parseFromString(raw, 'image/svg+xml').documentElement;
  return svg;
}

const sources = import.meta.glob<string>(['../**/*.{ts,tsx}', '!../**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('Icon', () => {
  it('la interfaz usa los íconos del set, nunca emoji (DEC-10)', () => {
    expect(Object.keys(sources).length).toBeGreaterThan(50);
    const withEmoji = Object.entries(sources)
      .filter(([, code]) => /\p{Emoji_Presentation}|\uFE0F/u.test(code))
      .map(([path]) => path);
    expect(withEmoji).toEqual([]);
  });

  it('cubre exactamente el set del design system', () => {
    const names = Object.keys(references)
      .map((p) => p.replace(/^.*\/(.+)\.svg$/, '$1'))
      .sort();
    expect(names.length).toBe(28);
    expect([...ICON_NAMES].sort()).toEqual(names);
  });

  it.each(ICON_NAMES)('%s dibuja lo mismo que su referencia', (name) => {
    const { container } = render(<Icon name={name} />);
    const svg = container.querySelector('svg');
    expect(svg).not.toBeNull();
    expect(shapes(svg as SVGSVGElement)).toEqual(shapes(referenceSvg(name)));
  });

  it('hereda el color del contexto y es decorativo', () => {
    const { container } = render(<Icon name="trash" />);
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('viewBox', '0 0 24 24');
    expect(svg).toHaveAttribute('fill', 'none');
    expect(svg).toHaveAttribute('stroke', 'currentColor');
    expect(svg).toHaveAttribute('stroke-width', '2');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('con label deja de ser decorativo: es una imagen con nombre', () => {
    const { getByRole } = render(<Icon name="zap" label="Genera dolor" />);
    const svg = getByRole('img', { name: 'Genera dolor' });
    expect(svg).not.toHaveAttribute('aria-hidden');
    expect(svg).toHaveAttribute('focusable', 'false');
  });

  it('los puntos rellenos de palette usan currentColor, no una tinta fija', () => {
    const { container } = render(<Icon name="palette" />);
    const dots = container.querySelectorAll('circle');
    expect(dots).toHaveLength(3);
    for (const dot of dots) expect(dot).toHaveAttribute('fill', 'currentColor');
  });
});
