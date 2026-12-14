import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it } from 'vitest';
import { Calculator } from './Calculator';

// Spec 005: CAL-A3..A7, A9. Sin I/O (CAL-A10): solo recibe el RM.
const dial = () => screen.getByRole('img', { name: /% de/ });
const custom = () => screen.getByRole('textbox', { name: 'Porcentaje personalizado' });
const pressed = () => screen.queryAllByRole('button', { pressed: true });

describe('Calculator', () => {
  beforeEach(() => localStorage.clear());

  it('vive en una sección «Carga calculada» y arranca en 80 % y Aproximado (CAL-A3, A5)', () => {
    render(<Calculator rmKg={100} />);
    expect(screen.getByRole('region', { name: 'Carga calculada' })).toBeInTheDocument();
    expect(pressed()).toHaveLength(1);
    expect(pressed()[0]).toHaveTextContent('80 %');
    expect(dial()).toHaveAccessibleName('80 % de 100 kg: 80 kg, carga nivel 3');
    expect(screen.getByRole('radio', { name: 'Aproximado' })).toBeChecked();
    expect(screen.getAllByRole('radio')).toHaveLength(2);
  });

  it('85 % de 100 kg = 85 y el nivel con su palabra (CAL-A7, A9)', async () => {
    render(<Calculator rmKg={100} />);
    await userEvent.click(screen.getByRole('button', { name: /85 %/ }));
    expect(dial()).toHaveAccessibleName('85 % de 100 kg: 85 kg, carga nivel 3');
    expect(screen.getByText('Nivel 3 · carga media')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /95 %/ }));
    expect(screen.getByText('Nivel 5 · carga máxima')).toBeInTheDocument();
  });

  it('80 % de 24 → 19 con «exacto: 19,2 kg»; en Exacto desaparece (CAL-A6, A9)', async () => {
    render(<Calculator rmKg={24} />);
    expect(dial()).toHaveAccessibleName('80 % de 24 kg: 19 kg, carga nivel 3');
    expect(screen.getByText('exacto: 19,2 kg')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Exacto' }));
    expect(dial()).toHaveAccessibleName('80 % de 24 kg: 19,2 kg, carga nivel 3');
    expect(screen.queryByText(/exacto:/)).not.toBeInTheDocument();
  });

  it('sin diferencia de redondeo no muestra «exacto» (CAL-A6)', () => {
    render(<Calculator rmKg={100} />);
    expect(screen.queryByText(/exacto:/)).not.toBeInTheDocument();
  });

  it('un % personalizado válido reemplaza al chip y acepta coma (CAL-A4)', async () => {
    render(<Calculator rmKg={100} />);
    await userEvent.type(custom(), '72,5');
    expect(pressed()).toHaveLength(0);
    expect(dial()).toHaveAccessibleName('72,5 % de 100 kg: 72,5 kg, carga nivel 2');
    await userEvent.clear(custom());
    expect(pressed()[0]).toHaveTextContent('80 %');
  });

  it.each(['0', '-5', '201', 'abc'])(
    'un % personalizado %s muestra el error y «—», sin NaN (CAL-A4)',
    async (value) => {
      render(<Calculator rmKg={100} />);
      await userEvent.type(custom(), value);
      expect(custom()).toHaveAccessibleDescription('Ingresá un porcentaje entre 1 y 200');
      expect(within(dial()).getByText('—')).toBeInTheDocument();
      expect(document.body.textContent).not.toMatch(/NaN/);
    },
  );

  it('tocar un chip vacía el personalizado (CAL-A4)', async () => {
    render(<Calculator rmKg={100} />);
    await userEvent.type(custom(), '201');
    await userEvent.click(screen.getByRole('button', { name: /90 %/ }));
    expect(custom()).toHaveValue('');
    expect(custom()).not.toHaveAttribute('aria-invalid');
    expect(dial()).toHaveAccessibleName('90 % de 100 kg: 90 kg, carga nivel 4');
  });

  it('el redondeo elegido se recuerda al volver a montar (CAL-A5)', async () => {
    const first = render(<Calculator rmKg={24} />);
    await userEvent.click(screen.getByRole('radio', { name: 'Exacto' }));
    expect(dial()).toHaveAccessibleName('80 % de 24 kg: 19,2 kg, carga nivel 3');
    first.unmount();
    render(<Calculator rmKg={24} />);
    expect(screen.getByRole('radio', { name: 'Exacto' })).toBeChecked();
    expect(dial()).toHaveAccessibleName('80 % de 24 kg: 19,2 kg, carga nivel 3');
  });

  it('un RM nuevo recalcula al instante (CAL-A8)', () => {
    const { rerender } = render(<Calculator rmKg={100} />);
    rerender(<Calculator rmKg={120} />);
    expect(dial()).toHaveAccessibleName('80 % de 120 kg: 96 kg, carga nivel 3');
  });
});
