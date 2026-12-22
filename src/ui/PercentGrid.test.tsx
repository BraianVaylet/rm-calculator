import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import bundle from '../../design-system/components/bundle.css?raw';
import tokens from '../../design-system/tokens.css?raw';
import {
  ACCENTS,
  contrastRatio,
  deriveAccent,
  mix,
  THEME_SURFACES,
  type Theme,
} from '../domain/accent';
import { calculate } from '../domain/calculator';
import { PercentGrid } from './PercentGrid';

// Los chips salen del dominio: la grilla no recalcula, solo muestra.
const chipsFor = (rmKg: number, pct = 80, custom = '') =>
  calculate({ rmKg, pct, custom, round: 'approx' }).chips;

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
    expect(buttons[0]?.querySelector('.bv-pct__kg')).toHaveTextContent(/^107,5 kg$/);
    expect(buttons[3]).toHaveTextContent('140,5 kg');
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

  // CAL-A3 (v2, UI-6): la marca de nivel se mezclaba con el acento; el nivel queda en el dial.
  it('las celdas no llevan marca de color de nivel (CAL-A3)', () => {
    const { container } = render(<PercentGrid chips={chipsFor(165)} onSelect={() => {}} />);
    expect(container.querySelector('[data-level]')).toBeNull();
    expect(container.querySelector('.bv-pct__tick')).toBeNull();
  });

  it('es una grilla bv-pct-grid de botones type=button', () => {
    const { container } = render(<PercentGrid chips={chipsFor(165)} onSelect={() => {}} />);
    expect(container.firstElementChild).toHaveClass('bv-pct-grid');
    for (const b of screen.getAllByRole('button')) expect(b).toHaveAttribute('type', 'button');
  });
});

// CAL-A3 (v2, UI-6): el activo se ve como el registro elegido del historial.
describe('PercentGrid en el design system', () => {
  const rule = (selector: string) =>
    bundle.match(new RegExp(`${selector.replace(/[.[\]"=]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ??
    '';

  it('el activo usa borde de acento y fondo de acento suave, como .bv-hrow (CAL-A3)', () => {
    const pressed = rule('.bv-pct[aria-pressed="true"]');
    expect(pressed).toContain('border-color: var(--accent)');
    expect(pressed).toContain('background: var(--accent-soft)');
    expect(pressed).not.toContain('var(--on-accent)');
    expect(bundle).not.toContain('.bv-pct__tick');
  });

  // USO-A5: lo que se busca es el peso; antes iba a 11 px en gris.
  it('USO-A5: en el chip manda el peso, con el porcentaje más chico y en gris', () => {
    expect(rule('.bv-pct__kg')).toContain('font: var(--text-num-lg)');
    expect(rule('.bv-pct__kg')).toContain('color: var(--ink)');
    expect(rule('.bv-pct__pct')).toContain('font: var(--text-num)');
    expect(rule('.bv-pct__pct')).toContain('color: var(--ink-muted)');
  });

  // Colores de texto de tokens.css: el peso en ink y el porcentaje en ink-muted.
  const inkOf = (theme: Theme, token: 'ink' | 'ink-muted') => {
    const block =
      theme === 'light'
        ? tokens.split('[data-theme="dark"]')[0]
        : tokens.split('[data-theme="dark"]')[1];
    const hex = block?.match(new RegExp(`--${token}:\\s*(#[0-9a-fA-F]{6})`))?.[1];
    if (!hex) throw new Error(`falta --${token} en ${theme}`);
    return hex;
  };

  it.each(
    (['light', 'dark'] as const).flatMap((theme) => ACCENTS.map((a) => [theme, a.id] as const)),
  )('en %s con %s, % y kg del activo se leen a ≥ 4,5:1', (theme, id) => {
    const { accent } = deriveAccent(id, theme);
    const alpha = theme === 'light' ? 0.16 : 0.2;
    const background = mix(THEME_SURFACES[theme].base, accent, alpha);
    expect(contrastRatio(inkOf(theme, 'ink'), background)).toBeGreaterThanOrEqual(4.5);
    expect(contrastRatio(inkOf(theme, 'ink-muted'), background)).toBeGreaterThanOrEqual(4.5);
  });
});
