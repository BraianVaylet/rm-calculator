import { readFileSync } from 'node:fs';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RmEntry } from '../domain/models';
import { ProgressChart } from './ProgressChart';

let seq = 0;
function entry(date: string, rmKg: number | null, extra: Partial<RmEntry> = {}): RmEntry {
  seq += 1;
  return { id: `e${seq}`, date, rmKg, reps: null, comment: null, createdAt: seq, ...extra };
}

// Del más nuevo al más viejo, como llega el historial.
const history = (): RmEntry[] => [
  entry('2026-12-01', 100, { id: 'last', comment: 'PR con cinturón' }),
  entry('2026-06-01', 90, { id: 'mid' }),
  entry('2026-02-01', 80, { id: 'first', comment: 'primer intento' }),
];

const WIDTH = 320;
const figure = () => screen.getByRole('figure', { name: /^Progreso/ });
const chart = () => figure().querySelector('svg') as SVGSVGElement;
const plot = () => screen.getByRole('slider', { name: 'Seleccionar punto del gráfico' });
const detail = () => screen.getByTestId('chart-detail');

/**
 * Toca el gráfico en la x del viewBox. Por defecto el SVG mide en pantalla lo mismo que su
 * viewBox; `screen` lo corre y lo escala para probar la conversión.
 */
function pointAt(x: number, screen = { left: 0, scale: 1 }) {
  const svg = chart();
  svg.getBoundingClientRect = () => ({ left: screen.left, width: WIDTH * screen.scale }) as DOMRect;
  fireEvent.pointerDown(svg, { clientX: screen.left + x * screen.scale });
}

describe('ProgressChart: cuándo se muestra (GRA-A1, GRA-A2)', () => {
  it('GRA-A2: con 0 o 1 registros no muestra nada', () => {
    const { container, rerender } = render(<ProgressChart entries={[]} gimnastico={false} />);
    expect(container).toBeEmptyDOMElement();
    rerender(<ProgressChart entries={[entry('2026-01-01', 80)]} gimnastico={false} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('GRA-A2: los registros sin valor no cuentan', () => {
    const { container } = render(
      <ProgressChart
        entries={[entry('2026-02-01', null, { reps: 10 }), entry('2026-01-01', 80)]}
        gimnastico={false}
      />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it('GRA-A1, A8: con 2 registros, gráfico con el resumen de la progresión', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    expect(figure()).toHaveAccessibleName(
      'Progreso: de 80 kg el 01/02/2026 a 100 kg el 01/12/2026',
    );
  });

  it('GRA-A1: en gimnásticos grafica reps', () => {
    render(
      <ProgressChart
        entries={[entry('2026-03-01', null, { reps: 12 }), entry('2026-01-01', null, { reps: 8 })]}
        gimnastico
        width={WIDTH}
      />,
    );
    expect(figure()).toHaveAccessibleName(
      'Progreso: de 8 reps el 01/01/2026 a 12 reps el 01/03/2026',
    );
  });

  it('GRA-A7: rotula primera y última fecha y el valor mínimo y máximo', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    const labels = [...chart().querySelectorAll('text')].map((node) => node.textContent);
    expect(labels).toEqual(expect.arrayContaining(['01/02/2026', '01/12/2026', '80 kg', '100 kg']));
  });

  it('GRA-A5: el SVG ocupa el ancho de la columna', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    expect(chart()).toHaveAttribute('width', '100%');
    expect(chart()).toHaveAttribute('viewBox', `0 0 ${WIDTH} 160`);
  });
});

describe('ProgressChart: selección (GRA-A3)', () => {
  it('GRA-A3: arranca en el último punto, con valor, fecha y comentario', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    expect(detail()).toHaveTextContent('100 kg');
    expect(detail()).toHaveTextContent('01/12/2026');
    expect(detail()).toHaveTextContent('PR con cinturón');
    expect(detail()).toHaveAttribute('aria-live', 'polite');
  });

  it('GRA-A3: tocar cerca de un punto lo selecciona', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    pointAt(30);
    expect(detail()).toHaveTextContent('80 kg');
    expect(detail()).toHaveTextContent('01/02/2026');
    expect(detail()).toHaveTextContent('primer intento');
    // 01/06 cae a 120 de 303 días: x ≈ 132.
    pointAt(150);
    expect(detail()).toHaveTextContent('90 kg');
    expect(detail()).not.toHaveTextContent('primer intento');
  });

  it('GRA-A3: el toque se convierte a la escala del SVG en pantalla', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    // Dibujado al doble y corrido 10 px: el toque en pantalla 310 es la x 150 del gráfico.
    pointAt(150, { left: 10, scale: 2 });
    expect(detail()).toHaveTextContent('90 kg');
  });

  it('GRA-A3: ← y → mueven la selección sin salirse del rango', async () => {
    // Pasarse del borde no puede romper el handler (React lo reporta a window, no al test).
    const errors = vi.fn((event: Event) => event.preventDefault());
    window.addEventListener('error', errors);
    const user = userEvent.setup();
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    plot().focus();
    await user.keyboard('{ArrowRight}');
    expect(detail()).toHaveTextContent('100 kg');
    expect(plot()).toHaveAttribute('aria-valuenow', '3');
    await user.keyboard('{ArrowLeft}');
    expect(detail()).toHaveTextContent('90 kg');
    expect(plot()).toHaveAttribute('aria-valuenow', '2');
    expect(plot()).toHaveAttribute('aria-valuetext', '90 kg, 01/06/2026');
    await user.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
    expect(detail()).toHaveTextContent('80 kg');
    await user.keyboard('{ArrowRight}');
    expect(detail()).toHaveTextContent('90 kg');
    window.removeEventListener('error', errors);
    expect(errors).not.toHaveBeenCalled();
  });

  it('el área de trazado es enfocable y no bloquea el scroll vertical', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    expect(plot()).toHaveAttribute('tabindex', '0');
    expect(plot()).toHaveAttribute('aria-valuemin', '1');
    expect(plot()).toHaveAttribute('aria-valuemax', '3');
    // El dibujo es decorativo para lectores: el nombre lo lleva la figura y el valor, el slider.
    expect(chart()).toHaveAttribute('aria-hidden', 'true');
    expect(chart()).toHaveClass('bv-chart__svg');
  });

  it('si el punto elegido desaparece, vuelve al último', () => {
    const entries = history();
    const { rerender } = render(
      <ProgressChart entries={entries} gimnastico={false} width={WIDTH} />,
    );
    pointAt(150);
    expect(detail()).toHaveTextContent('90 kg');
    rerender(
      <ProgressChart
        entries={entries.filter((item) => item.id !== 'mid')}
        gimnastico={false}
        width={WIDTH}
      />,
    );
    expect(detail()).toHaveTextContent('100 kg');
  });

  it('marca el punto elegido con su clase propia', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    const selected = chart().querySelectorAll('.bv-chart__dot--selected');
    expect(selected).toHaveLength(1);
    expect(chart().querySelectorAll('.bv-chart__dot')).toHaveLength(3);
  });
});

describe('ProgressChart: sin colores ni librerías (GRA-A4, GRA-A6)', () => {
  it('GRA-A4: el markup no trae colores literales: todo va por clase', () => {
    render(<ProgressChart entries={history()} gimnastico={false} width={WIDTH} />);
    for (const node of chart().querySelectorAll('*')) {
      expect(node.getAttribute('fill')).toBeNull();
      expect(node.getAttribute('stroke')).toBeNull();
      expect(node.getAttribute('style')).toBeNull();
    }
  });

  it('GRA-A6: package.json sin librerías de gráficos', () => {
    const pkg = JSON.parse(readFileSync('package.json', 'utf8')) as Record<string, object>;
    const names = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies });
    expect(names.filter((name) => /chart|d3|recharts|victory|nivo|plot/i.test(name))).toEqual([]);
  });
});
