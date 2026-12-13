import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import type { EntryFormValues } from '../domain/entries';
import { type EntryErrors, EntryFields } from './EntryFields';

const empty: EntryFormValues = { rm: '', reps: '', date: '2026-12-12', comment: '' };

function Harness({
  gimnastico = false,
  errors = {},
  lastHint,
  onValues,
}: {
  gimnastico?: boolean;
  errors?: EntryErrors;
  lastHint?: 'next' | 'go';
  onValues?: (values: EntryFormValues) => void;
}) {
  const [values, setValues] = useState(empty);
  return (
    <EntryFields
      gimnastico={gimnastico}
      values={values}
      errors={errors}
      {...(lastHint ? { lastHint } : {})}
      onChange={(patch) => {
        const next = { ...values, ...patch };
        setValues(next);
        onValues?.(next);
      }}
    />
  );
}

// Campos del registro, spec 004 REG-A1..A3. Los usan el alta (FE-3) y el detalle (FE-4).
describe('EntryFields', () => {
  it('REG-A1: en modo común pide «RM (kg)» decimal y no las reps', () => {
    render(<Harness />);
    const rm = screen.getByLabelText('RM (kg)');
    expect(rm).toHaveAttribute('inputmode', 'decimal');
    expect(rm).toHaveAttribute('placeholder', 'Ej: 100');
    expect(screen.queryByLabelText('Máximo de repeticiones (opcional)')).toBeNull();
  });

  it('REG-A1: en modo gimnástico pide las reps enteras y no el RM', () => {
    render(<Harness gimnastico />);
    const reps = screen.getByLabelText('Máximo de repeticiones (opcional)');
    expect(reps).toHaveAttribute('inputmode', 'numeric');
    expect(reps).toHaveAttribute('placeholder', 'Ej: 12');
    expect(screen.queryByLabelText('RM (kg)')).toBeNull();
  });

  it('REG-A2 y A3: fecha con el valor dado y comentario opcional con su límite', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Fecha')).toHaveValue('2026-12-12');
    expect(screen.getByLabelText('Fecha')).toHaveAttribute('type', 'date');
    const comment = screen.getByLabelText('Comentario (opcional)');
    expect(comment).toHaveAttribute('maxlength', '300');
    expect(comment).toHaveAttribute('placeholder', 'Ej: con cinturón, sin dolor de hombro…');
  });

  it('el comentario es «siguiente» por defecto y «go» si es el último campo', () => {
    const { unmount } = render(<Harness />);
    expect(screen.getByLabelText('Comentario (opcional)')).toHaveAttribute('enterkeyhint', 'next');
    unmount();
    render(<Harness lastHint="go" />);
    expect(screen.getByLabelText('Comentario (opcional)')).toHaveAttribute('enterkeyhint', 'go');
  });

  it('muestra cada error bajo su campo', () => {
    render(<Harness errors={{ rmKg: 'Ingresá un número mayor a 0', date: 'Fecha inexistente' }} />);
    expect(screen.getByLabelText('RM (kg)')).toHaveAccessibleDescription(
      'Ingresá un número mayor a 0',
    );
    expect(screen.getByLabelText('Fecha')).toHaveAccessibleDescription('Fecha inexistente');
  });

  it('avisa cada cambio con el campo tocado', async () => {
    const onValues = vi.fn();
    render(<Harness onValues={onValues} />);
    await userEvent.type(screen.getByLabelText('RM (kg)'), '72,5');
    await userEvent.type(screen.getByLabelText('Comentario (opcional)'), 'ok');
    expect(onValues).toHaveBeenLastCalledWith({ ...empty, rm: '72,5', comment: 'ok' });
  });
});
