import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { calculate } from '../domain/calculator';
import { LoadDial } from './LoadDial';
import { LoadScale } from './LoadScale';

const CIRCUMFERENCE = 2 * Math.PI * 115;

function arc(container: HTMLElement) {
  const el = container.querySelector('.bv-dial__arc');
  if (!el) throw new Error('sin arco');
  return el;
}

describe('LoadDial', () => {
  it('el disco es una imagen con porcentaje, RM, resultado y nivel en el nombre', () => {
    render(<LoadDial pct={85} rmKg={165} result={140} exact={140.25} />);
    expect(screen.getByRole('img', { name: '85 % de 165 kg: 140 kg, carga nivel 3' })).toHaveClass(
      'bv-dial',
    );
  });

  it('el centro muestra "{pct} % de {RM} kg", el resultado y "kg"', () => {
    render(<LoadDial pct={80} rmKg={72.5} result={57.5} exact={58} />);
    expect(screen.getByText('80 % de 72,5 kg')).toHaveClass('bv-dial__eyebrow');
    expect(screen.getByText('57,5')).toHaveClass('bv-dial__value');
    expect(screen.getByText('kg')).toHaveClass('bv-dial__unit');
  });

  it('muestra el exacto solo si el consumidor lo pasa (el redondeo lo cambió)', () => {
    const { rerender } = render(<LoadDial pct={80} rmKg={72.5} result={57.5} exact={58} />);
    expect(screen.getByText('exacto: 58 kg')).toHaveClass('bv-dial__exact');
    rerender(<LoadDial pct={85} rmKg={100} result={85} exact={null} />);
    expect(screen.queryByText(/exacto/)).not.toBeInTheDocument();
  });

  it('con los datos de calculate cumple los resultados de referencia de CAL-A9', () => {
    const s = calculate({ rmKg: 72.5, pct: 80, custom: '', round: '2.5' });
    render(
      <LoadDial
        pct={s.activePct}
        rmKg={72.5}
        result={s.result}
        exact={s.showExact ? s.exact : null}
      />,
    );
    expect(screen.getByText('57,5')).toBeInTheDocument();
    expect(screen.getByText('exacto: 58 kg')).toBeInTheDocument();
  });

  it('nunca muestra ruido binario: 56.25000000000001 → 56,25', () => {
    render(<LoadDial pct={75} rmKg={75} result={56.25000000000001} exact={null} />);
    expect(screen.getByText('56,25')).toBeInTheDocument();
  });

  it('sin resultado (% personalizado inválido) muestra "—"', () => {
    render(<LoadDial pct={80} rmKg={100} result={null} exact={null} />);
    expect(screen.getByText('—')).toHaveClass('bv-dial__value');
    expect(
      screen.getByRole('img', { name: '80 % de 100 kg: sin resultado, carga nivel 3' }),
    ).toBeInTheDocument();
  });

  it.each([
    [0, CIRCUMFERENCE],
    [85, CIRCUMFERENCE * 0.15],
    [100, 0],
    [150, 0],
  ])('el arco llena %s %% (por encima de 100 queda completo)', (pct, offset) => {
    const { container } = render(<LoadDial pct={pct} rmKg={100} result={pct} exact={null} />);
    const el = arc(container);
    expect(Number(el.getAttribute('stroke-dasharray'))).toBeCloseTo(CIRCUMFERENCE, 1);
    expect(Number(el.getAttribute('stroke-dashoffset'))).toBeCloseTo(offset, 1);
  });

  it('el arco toma el nivel y el chip lo dice con número y palabra', () => {
    const { container } = render(<LoadDial pct={90} rmKg={100} result={90} exact={null} />);
    expect(arc(container)).toHaveAttribute('data-level', '4');
    const chip = screen.getByText('Nivel 4 · carga pesada');
    expect(chip).toHaveClass('bv-chip');
    expect(chip).toHaveAttribute('data-level', '4');
  });

  it('por encima de 100 % el nivel se mantiene en 5', () => {
    const { container } = render(<LoadDial pct={120} rmKg={100} result={120} exact={null} />);
    expect(arc(container)).toHaveAttribute('data-level', '5');
    expect(screen.getByText('Nivel 5 · carga máxima')).toBeInTheDocument();
  });

  it('un % personalizado con decimales se escribe en es-AR', () => {
    render(<LoadDial pct={72.5} rmKg={100} result={72.5} exact={null} />);
    expect(screen.getByText('72,5 % de 100 kg')).toBeInTheDocument();
  });
});

describe('LoadScale', () => {
  it('es una imagen que dice el nivel y su palabra', () => {
    render(<LoadScale level={3} />);
    expect(screen.getByRole('img', { name: 'Carga en nivel 3 de 5: media' })).toHaveClass(
      'bv-scale',
    );
  });

  it('enciende los pasos hasta el nivel alcanzado', () => {
    const { container } = render(<LoadScale level={3} />);
    const steps = [...container.querySelectorAll('.bv-scale__step')];
    expect(steps.map((s) => s.getAttribute('data-level'))).toEqual(['1', '2', '3', '4', '5']);
    expect(steps.map((s) => s.getAttribute('data-on'))).toEqual([
      'true',
      'true',
      'true',
      'false',
      'false',
    ]);
  });

  it('muestra los extremos de la escala', () => {
    render(<LoadScale level={1} />);
    expect(screen.getByText('Liviana')).toBeInTheDocument();
    expect(screen.getByText('Máxima')).toBeInTheDocument();
  });
});
