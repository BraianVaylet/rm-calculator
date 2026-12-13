import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { AppError } from '../domain/errors';
import { SyncErrorBanner } from './SyncErrorBanner';

// OFF-A5: el servidor rechazó un cambio al sincronizar.
describe('SyncErrorBanner', () => {
  it('sin error no muestra nada', () => {
    const { container } = render(<SyncErrorBanner error={null} onDismiss={() => {}} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('con error: alerta con el mensaje del catálogo y «Entendido» la cierra', async () => {
    const onDismiss = vi.fn();
    render(<SyncErrorBanner error={new AppError('SYNC_FAILED')} onDismiss={onDismiss} />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'No pudimos guardar un cambio. Revisá los datos y probá de nuevo.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Entendido' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
  });

  it('al aparecer no le saca el foco al campo donde estás escribiendo', () => {
    const { rerender } = render(
      <>
        <input aria-label="Peso" />
        <SyncErrorBanner error={null} onDismiss={() => {}} />
      </>,
    );
    const field = screen.getByLabelText('Peso');
    field.focus();
    rerender(
      <>
        <input aria-label="Peso" />
        <SyncErrorBanner error={new AppError('SYNC_FAILED')} onDismiss={() => {}} />
      </>,
    );
    expect(field).toHaveFocus();
  });
});
