import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UpdateNotice, type UpdatePhase } from './UpdateNotice';

// APA-A11 (007 tech §5.1): barra inferior role="status" con un texto por fase.
function setup(phase: UpdatePhase, progress = 0) {
  const handlers = { onUpdate: vi.fn(), onDismiss: vi.fn(), onRetry: vi.fn() };
  const view = render(<UpdateNotice phase={phase} progress={progress} {...handlers} />);
  return { ...handlers, view };
}

const bar = () => screen.queryByRole('status');

describe('UpdateNotice (APA-A11)', () => {
  it('oculto: no hay barra', () => {
    setup('hidden');
    expect(bar()).toBeNull();
  });

  it('oferta: texto literal y «Ahora no» antes de «Actualizar», sin robar el foco', async () => {
    const { onUpdate, onDismiss } = setup('offer');
    const status = bar() as HTMLElement;
    expect(status).toHaveTextContent(
      'Hay una versión nueva de la app. Se instala en unos segundos.',
    );
    expect(within(status).getByText('versión nueva').tagName).toBe('STRONG');
    expect(
      within(status)
        .getAllByRole('button')
        .map((b) => b.textContent),
    ).toEqual(['Ahora no', 'Actualizar']);
    expect(document.activeElement).toBe(document.body);
    await userEvent.click(screen.getByRole('button', { name: 'Ahora no' }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
  });

  it('instalando: progressbar con el valor, porcentaje oculto al lector y relleno con scaleX', () => {
    setup('installing', 42);
    const status = bar() as HTMLElement;
    expect(status).toHaveTextContent('Instalando la versión nueva…');
    expect(within(status).getByText('Instalando').tagName).toBe('STRONG');
    const progressbar = within(status).getByRole('progressbar', {
      name: 'Instalación de la versión nueva',
    });
    expect(progressbar).toHaveAttribute('aria-valuenow', '42');
    expect(progressbar).toHaveAttribute('aria-valuemin', '0');
    expect(progressbar).toHaveAttribute('aria-valuemax', '100');
    expect(within(status).getByText('42 %')).toHaveAttribute('aria-hidden', 'true');
    expect(within(status).getByTestId('update-progress-fill')).toHaveStyle({
      transform: 'scaleX(0.42)',
    });
    expect(within(status).queryByRole('button')).toBeNull();
  });

  it('listo: «Listo. Reiniciando…» con la barra llena', () => {
    setup('ready', 100);
    const status = bar() as HTMLElement;
    expect(status).toHaveTextContent('Listo. Reiniciando…');
    expect(within(status).getByText('Listo.').tagName).toBe('STRONG');
    expect(within(status).getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100');
  });

  it('fallo: texto literal y «Reintentar»', async () => {
    const { onRetry } = setup('failed');
    const status = bar() as HTMLElement;
    expect(status).toHaveTextContent(
      'No se pudo terminar la actualización. Tus marcas siguen guardadas.',
    );
    expect(within(status).getByText('No se pudo terminar').tagName).toBe('STRONG');
    await userEvent.click(within(status).getByRole('button', { name: 'Reintentar' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it('actualizada: confirmación literal, sin botones', () => {
    setup('updated');
    const status = bar() as HTMLElement;
    expect(status).toHaveTextContent('App actualizada. Ya tenés la versión nueva.');
    expect(within(status).getByText('App actualizada.').tagName).toBe('STRONG');
    expect(within(status).queryByRole('button')).toBeNull();
  });
});

describe('UpdateNotice: el CTA de la Home no queda tapado (007 tech §5.1)', () => {
  it('visible publica su alto en --bv-update-bar; oculta, lo quita', () => {
    const { view, onUpdate, onDismiss, onRetry } = setup('offer');
    const root = document.documentElement;
    expect(root.style.getPropertyValue('--bv-update-bar')).toMatch(/^\d+px$/);
    view.rerender(
      <UpdateNotice
        phase="hidden"
        progress={0}
        onUpdate={onUpdate}
        onDismiss={onDismiss}
        onRetry={onRetry}
      />,
    );
    expect(root.style.getPropertyValue('--bv-update-bar')).toBe('');
  });
});
