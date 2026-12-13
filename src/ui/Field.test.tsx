import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Check, Field } from './Field';

describe('Field', () => {
  it('asocia el label al control con un id generado', () => {
    render(<Field label="Alias">{(control) => <input {...control} />}</Field>);
    const input = screen.getByLabelText('Alias');
    expect(input).toHaveClass('bv-field__input');
    expect(input.id).not.toBe('');
  });

  it('dos campos con el mismo label no comparten id', () => {
    render(
      <>
        <Field label="Kg">{(control) => <input {...control} />}</Field>
        <Field label="Kg">{(control) => <input {...control} />}</Field>
      </>,
    );
    const [a, b] = screen.getAllByLabelText('Kg');
    expect(a?.id).not.toBe(b?.id);
  });

  it('la ayuda describe al control', () => {
    render(
      <Field label="Alias" hint="Entre 2 y 40 caracteres">
        {(control) => <input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText('Alias');
    expect(input).toHaveAccessibleDescription('Entre 2 y 40 caracteres');
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(screen.getByText('Entre 2 y 40 caracteres')).toHaveClass('bv-field__help');
  });

  it('con error: aria-invalid, el error describe al control y la ayuda desaparece', () => {
    render(
      <Field label="Porcentaje" hint="Entre 1 y 200" error="Ingresá un porcentaje entre 1 y 200">
        {(control) => <input {...control} />}
      </Field>,
    );
    const input = screen.getByLabelText('Porcentaje');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Ingresá un porcentaje entre 1 y 200');
    expect(screen.getByText('Ingresá un porcentaje entre 1 y 200')).toHaveClass('bv-field__error');
    expect(screen.queryByText('Entre 1 y 200')).toBeNull();
  });

  it('sin error ni ayuda no deja una descripción colgando', () => {
    render(<Field label="Alias">{(control) => <input {...control} />}</Field>);
    expect(screen.getByLabelText('Alias')).not.toHaveAttribute('aria-describedby');
  });

  it('el sufijo se muestra sin ser parte del nombre del control', () => {
    render(
      <Field label="RM" suffix="kg">
        {(control) => <input {...control} type="number" />}
      </Field>,
    );
    expect(screen.getByText('kg')).toHaveClass('bv-field__affix');
    expect(screen.getByText('kg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('spinbutton', { name: 'RM' })).toBeInTheDocument();
  });

  it('sirve igual para textarea', () => {
    render(
      <Field label="Comentario">
        {(control) => (
          <textarea {...control} className={`${control.className} bv-field__textarea`} />
        )}
      </Field>,
    );
    expect(screen.getByLabelText('Comentario').tagName).toBe('TEXTAREA');
  });
});

describe('Check', () => {
  it('es un checkbox nativo con título como nombre y ayuda como descripción', async () => {
    const onChange = vi.fn();
    render(
      <Check
        title="Ejercicio gimnástico"
        hint="Sin cálculo de cargas."
        boxed
        checked={false}
        onChange={onChange}
      />,
    );
    const box = screen.getByRole('checkbox', { name: 'Ejercicio gimnástico' });
    expect(box).toHaveAccessibleDescription('Sin cálculo de cargas.');
    expect(box.closest('label')).toHaveClass('bv-check', 'bv-check--boxed');
    await userEvent.click(screen.getByText('Ejercicio gimnástico'));
    expect(onChange).toHaveBeenCalledOnce();
  });

  it('tono danger para «Genera dolor»', () => {
    render(<Check title="Genera dolor" tone="danger" defaultChecked />);
    const box = screen.getByRole('checkbox', { name: 'Genera dolor' });
    expect(box).toBeChecked();
    expect(box.closest('label')).toHaveAttribute('data-tone', 'danger');
    expect(box.closest('label')).not.toHaveClass('bv-check--boxed');
  });
});
