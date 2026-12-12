import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { advanceOnEnter } from './advanceOnEnter';

function Form({ onSubmit }: { onSubmit: () => void }) {
  return (
    <form
      onKeyDown={advanceOnEnter}
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <input aria-label="Nombre" enterKeyHint="next" />
      <input aria-label="Oculto" type="hidden" />
      <input aria-label="Apagado" disabled />
      <input aria-label="Casilla" type="checkbox" />
      <button type="button">Ayuda</button>
      <input aria-label="Peso" enterKeyHint="go" />
      <button type="submit">Guardar</button>
    </form>
  );
}

// Deuda de FE-1: la tecla «Siguiente» del teclado de Android manda Enter, y el
// navegador envía el formulario a medio llenar.
describe('advanceOnEnter', () => {
  it('Enter en un campo con enterKeyHint="next" pasa al siguiente campo de texto habilitado (salta casillas y botones) sin enviar', async () => {
    const onSubmit = vi.fn();
    render(<Form onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Nombre'), 'Clean{Enter}');
    expect(screen.getByLabelText('Peso')).toHaveFocus();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('Enter en el último campo («go») envía', async () => {
    const onSubmit = vi.fn();
    render(<Form onSubmit={onSubmit} />);
    await userEvent.type(screen.getByLabelText('Peso'), '80{Enter}');
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });
});
