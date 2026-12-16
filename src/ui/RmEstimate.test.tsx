import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { todayLocal } from '../domain/format';
import { RmEstimate } from './RmEstimate';

/** `open`: abre la sección con su encabezado, que siempre arranca cerrada (EST-A4). */
async function setup({ hasRm = false, open = true } = {}) {
  const onSaveAsRm = vi.fn();
  const user = userEvent.setup();
  const view = render(<RmEstimate hasRm={hasRm} onSaveAsRm={onSaveAsRm} />);
  if (open) await user.click(screen.getByRole('button', { name: 'Estimación de RM' }));
  return { user, onSaveAsRm, view };
}

const kgField = () => screen.getByLabelText('Peso levantado (kg)');
const repsField = () => screen.getByLabelText('Repeticiones');
const result = () => screen.getByRole('status', { name: 'RM estimado' });

describe('RmEstimate (EST-A2, EST-A3)', () => {
  it('EST-A2: campos con sus placeholders y teclado numérico', async () => {
    await setup();
    expect(kgField()).toHaveAttribute('placeholder', 'Ej: 80');
    expect(kgField()).toHaveAttribute('inputmode', 'decimal');
    expect(repsField()).toHaveAttribute('placeholder', 'Ej: 5');
    expect(repsField()).toHaveAttribute('inputmode', 'numeric');
  });

  it('EST-A3: «—» sin datos y el RM estimado en vivo, con coma decimal', async () => {
    const { user } = await setup();
    expect(result()).toHaveTextContent('—');
    await user.type(kgField(), '100');
    expect(result()).toHaveTextContent('—');
    await user.type(repsField(), '5');
    expect(result()).toHaveTextContent('112,51 kg');
    await user.clear(kgField());
    await user.type(kgField(), '72,5');
    await user.clear(repsField());
    await user.type(repsField(), '1');
    expect(result()).toHaveTextContent('72,5 kg');
  });
});

describe('RmEstimate: errores al salir del campo (EST-A3)', () => {
  it('EST-A3: el error aparece al salir del campo, con el texto de la spec', async () => {
    const { user } = await setup();
    await user.type(kgField(), '0');
    expect(screen.queryByText('Ingresá un número mayor a 0')).not.toBeInTheDocument();
    await user.tab();
    expect(kgField()).toHaveAccessibleDescription('Ingresá un número mayor a 0');
    expect(kgField()).toHaveAttribute('aria-invalid', 'true');

    await user.type(repsField(), '21');
    expect(repsField()).not.toHaveAttribute('aria-invalid');
    await user.tab();
    expect(repsField()).toHaveAccessibleDescription('Ingresá un número entero entre 1 y 20');
    expect(result()).toHaveTextContent('—');
  });

  it('EST-A3: corregido el valor, el error se va sin volver a salir', async () => {
    const { user } = await setup();
    await user.type(kgField(), '1001');
    await user.tab();
    expect(kgField()).toHaveAccessibleDescription('Ingresá un número mayor a 0');
    await user.clear(kgField());
    await user.type(kgField(), '100');
    expect(kgField()).not.toHaveAttribute('aria-invalid');
  });

  it('salir de un campo vacío no marca error', async () => {
    const { user } = await setup();
    await user.click(kgField());
    await user.tab();
    expect(kgField()).not.toHaveAttribute('aria-invalid');
  });
});

describe('RmEstimate: abierta o cerrada (EST-A4)', () => {
  const toggle = () => screen.getByRole('button', { name: 'Estimación de RM' });

  it('EST-A4: sin RM también arranca cerrada', async () => {
    await setup({ hasRm: false, open: false });
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(kgField()).not.toBeVisible();
  });

  it('EST-A4: con RM arranca cerrada y el encabezado la abre y la cierra', async () => {
    const { user } = await setup({ hasRm: true, open: false });
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(kgField()).not.toBeVisible();

    await user.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveAttribute(
      'aria-controls',
      kgField().closest('[id]:not(input)')?.id ?? 'falta',
    );
    await user.type(kgField(), '80');

    await user.click(toggle());
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(kgField()).not.toBeVisible();

    // Cerrar no borra lo tipeado.
    await user.click(toggle());
    expect(kgField()).toHaveValue('80');
  });

  it('EST-A4: abierta, al pasar a tener RM se cierra; al perderlo no se reabre sola', async () => {
    const { view, onSaveAsRm } = await setup({ hasRm: false });
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    view.rerender(<RmEstimate hasRm onSaveAsRm={onSaveAsRm} />);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    view.rerender(<RmEstimate hasRm={false} onSaveAsRm={onSaveAsRm} />);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
  });

  it('perder el RM no cierra la sección que el atleta abrió', async () => {
    const { view, onSaveAsRm } = await setup({ hasRm: true });
    view.rerender(<RmEstimate hasRm={false} onSaveAsRm={onSaveAsRm} />);
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('RmEstimate: guardar como RM (EST-A5)', () => {
  const save = () => screen.getByRole('button', { name: 'Guardar como RM' });

  it('EST-A5: deshabilitado sin resultado', async () => {
    const { user } = await setup();
    expect(save()).toBeDisabled();
    expect(screen.queryByText('El RM estimado supera los 1000 kg.')).toBeNull();
    await user.type(kgField(), '100');
    expect(save()).toBeDisabled();
  });

  it('EST-A5: entrega RM estimado, fecha de hoy y comentario', async () => {
    const { user, onSaveAsRm } = await setup();
    await user.type(kgField(), '100');
    await user.type(repsField(), '5');
    await user.click(save());
    expect(onSaveAsRm).toHaveBeenCalledExactlyOnceWith({
      rmKg: 112.51,
      date: todayLocal(),
      comment: 'Estimado con 100 kg × 5 reps',
    });
  });

  it('un estimado de más de 1000 kg se muestra pero no se guarda, con su aviso', async () => {
    const { user } = await setup();
    await user.type(kgField(), '990');
    await user.type(repsField(), '10');
    expect(result()).toHaveTextContent('1.320,35 kg');
    expect(save()).toBeDisabled();
    expect(save()).toHaveAccessibleDescription('El RM estimado supera los 1000 kg.');
  });
});
