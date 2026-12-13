import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Segmented } from './Segmented';

const OPTIONS = [
  { value: 'exact', label: 'Exacto' },
  { value: '1.25', label: '1,25' },
  { value: '2.5', label: '2,5' },
  { value: '5', label: '5' },
] as const;

type Round = (typeof OPTIONS)[number]['value'];

function Harness({ onChange }: { onChange?: (v: Round) => void }) {
  const [value, setValue] = useState<Round>('2.5');
  return (
    <Segmented
      label="Redondeo en kg"
      options={OPTIONS}
      value={value}
      onChange={(v) => {
        setValue(v);
        onChange?.(v);
      }}
    />
  );
}

describe('Segmented', () => {
  it('es un radiogroup con nombre y marca la opción actual', () => {
    render(<Harness />);
    const group = screen.getByRole('radiogroup', { name: 'Redondeo en kg' });
    expect(group).toHaveClass('bv-segmented');
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.getByRole('radio', { name: '2,5' })).toBeChecked();
  });

  it('tocar una etiqueta elige su valor', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByText('Exacto'));
    expect(onChange).toHaveBeenCalledWith('exact');
    expect(screen.getByRole('radio', { name: 'Exacto' })).toBeChecked();
  });

  it('con flechas se mueve entre opciones como un grupo nativo', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.tab();
    expect(screen.getByRole('radio', { name: '2,5' })).toHaveFocus();
    await userEvent.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith('5');
  });

  it('dos grupos en la misma pantalla no se pisan', async () => {
    render(
      <>
        <Harness />
        <Harness />
      </>,
    );
    const [first] = screen.getAllByText('Exacto');
    if (first) await userEvent.click(first);
    const checked = screen.getAllByRole('radio').filter((r) => (r as HTMLInputElement).checked);
    expect(checked.map((r) => r.getAttribute('value'))).toEqual(['exact', '2.5']);
  });

  it('full ocupa el ancho', () => {
    render(<Segmented label="x" options={OPTIONS} value="5" onChange={() => {}} full />);
    expect(screen.getByRole('radiogroup')).toHaveClass('bv-segmented', 'bv-segmented--full');
  });
});
