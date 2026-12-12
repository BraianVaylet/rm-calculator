import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { calculate } from '../domain/calculator';
import { PercentGrid } from './PercentGrid';

// Los chips salen del dominio: la grilla no recalcula, solo muestra.
const chipsFor = (rmKg: number, pct = 80, custom = '') =>
  calculate({ rmKg, pct, custom, round: '2.5' }).chips;

describe('PercentGrid', () => {
  it('muestra los seis presets en orden, con el peso redondeado en es-AR', () => {
    render(<PercentGrid chips={chipsFor(165)} onSelect={() => {}} />);
    const buttons = screen.getAllByRole('button');
    expect(buttons.map((b) => within(b).getByText(/%$/).textContent)).toEqual([
      '65 %',
      '75 %',
      '80 %',
      '85 %',
      '90 %',
      '95 %',
    ]);
    expect(within(buttons[0] as HTMLElement).getByText('107,5 kg')).toHaveClass('bv-pct__kg');
    expect(within(buttons[3] as HTMLElement).getByText('140 kg')).toBeInTheDocument();
  });

  it('el activo lleva aria-pressed y ninguno con % personalizado', () => {
    const { rerender } = render(<PercentGrid chips={chipsFor(165, 85)} onSelect={() => {}} />);
    const pressed = screen.getAllByRole('button', { pressed: true });
    expect(pressed).toHaveLength(1);
    expect(pressed[0]).toHaveTextContent('85 %');

    rerender(<PercentGrid chips={chipsFor(165, 85, '72,5')} onSelect={() => {}} />);
    expect(screen.queryAllByRole('button', { pressed: true })).toHaveLength(0);
  });

  it('tocar un preset avisa con su porcentaje', async () => {
    const onSelect = vi.fn();
    render(<PercentGrid chips={chipsFor(165)} onSelect={onSelect} />);
    await userEvent.click(screen.getByRole('button', { name: /90 %/ }));
    expect(onSelect).toHaveBeenCalledWith(90);
  });

  it('cada celda lleva un tick decorativo con su nivel de carga', () => {
    const { container } = render(<PercentGrid chips={chipsFor(165)} onSelect={() => {}} />);
    const ticks = [...container.querySelectorAll('.bv-pct__tick')];
    expect(ticks.map((t) => t.getAttribute('data-level'))).toEqual(['2', '2', '3', '3', '4', '5']);
    for (const t of ticks) expect(t).toHaveAttribute('aria-hidden', 'true');
  });

  it('es una grilla bv-pct-grid de botones type=button', () => {
    const { container } = render(<PercentGrid chips={chipsFor(165)} onSelect={() => {}} />);
    expect(container.firstElementChild).toHaveClass('bv-pct-grid');
    for (const b of screen.getAllByRole('button')) expect(b).toHaveAttribute('type', 'button');
  });
});
