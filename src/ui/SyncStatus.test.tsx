import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SyncStatus } from './SyncStatus';

// OFF-A4: aviso discreto mientras haya escrituras sin confirmar.
describe('SyncStatus', () => {
  it('sin pendientes la región de estado existe y está vacía', () => {
    render(<SyncStatus count={0} />);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('con pendientes muestra el aviso literal y el punto oculto al lector', () => {
    render(<SyncStatus count={2} />);
    const status = screen.getByRole('status');
    expect(status).toHaveTextContent(/^Cambios sin sincronizar$/);
    const dot = status.querySelector('.bv-sync__dot');
    expect(dot).not.toBeNull();
    expect(dot).toHaveAttribute('aria-hidden', 'true');
  });
});
