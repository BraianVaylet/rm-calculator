import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Icon } from './Icons';
import { Spinner } from './Spinner';

describe('Button', () => {
  it('es secundario md por defecto y no envía formularios sin pedirlo', () => {
    render(<Button>Cancelar</Button>);
    const button = screen.getByRole('button', { name: 'Cancelar' });
    expect(button).toHaveClass('bv-button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-variant', 'secondary');
    expect(button).not.toHaveAttribute('data-size');
  });

  it('pasa variante, tamaño y ancho completo a la hoja', () => {
    render(
      <Button variant="primary" size="lg" full>
        Guardar
      </Button>,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('data-variant', 'primary');
    expect(button).toHaveAttribute('data-size', 'lg');
    expect(button).toHaveClass('bv-button--full');
  });

  it('acepta la variante soft (acento suave)', () => {
    render(<Button variant="soft">Registrar nuevo RM</Button>);
    expect(screen.getByRole('button')).toHaveAttribute('data-variant', 'soft');
  });

  it('dispara onClick', async () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Guardar</Button>);
    await userEvent.click(screen.getByRole('button'));
    expect(onClick).toHaveBeenCalledOnce();
  });

  describe('en carga', () => {
    it('queda aria-disabled, enfocable y con su etiqueta más el spinner', () => {
      render(<Button loading>Guardando…</Button>);
      const button = screen.getByRole('button', { name: 'Guardando…' });
      expect(button).toHaveAttribute('aria-disabled', 'true');
      expect(button).not.toBeDisabled();
      expect(button.querySelector('.bv-spinner')).not.toBeNull();
      expect(button.firstElementChild).toHaveClass('bv-spinner');
    });

    it('no dispara onClick ni con clic ni con teclado', async () => {
      const onClick = vi.fn();
      render(
        <Button loading onClick={onClick}>
          Guardando…
        </Button>,
      );
      const button = screen.getByRole('button');
      // pointer-events: none no existe en jsdom: el clic llega y lo frena el componente.
      await userEvent.click(button);
      button.focus();
      await userEvent.keyboard('{Enter}{ }');
      expect(onClick).not.toHaveBeenCalled();
    });

    it('un submit en carga no reenvía el formulario (Enter en un campo)', async () => {
      const onSubmit = vi.fn((e: SubmitEvent) => e.preventDefault());
      render(
        <form onSubmit={(e) => onSubmit(e.nativeEvent as SubmitEvent)}>
          <input aria-label="Alias" />
          <Button type="submit" loading>
            Guardando…
          </Button>
        </form>,
      );
      await userEvent.type(screen.getByLabelText('Alias'), 'braian{Enter}');
      await userEvent.click(screen.getByRole('button'));
      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('al terminar la carga vuelve a responder', async () => {
      const onClick = vi.fn();
      const { rerender } = render(
        <Button loading onClick={onClick}>
          Guardar
        </Button>,
      );
      rerender(<Button onClick={onClick}>Guardar</Button>);
      const button = screen.getByRole('button');
      expect(button).not.toHaveAttribute('aria-disabled');
      await userEvent.click(button);
      expect(onClick).toHaveBeenCalledOnce();
    });
  });
});

describe('IconButton', () => {
  it('exige etiqueta accesible y no envía formularios', async () => {
    const onClick = vi.fn();
    render(
      <IconButton label="Eliminar" tone="danger" onClick={onClick}>
        <Icon name="trash" />
      </IconButton>,
    );
    const button = screen.getByRole('button', { name: 'Eliminar' });
    expect(button).toHaveClass('bv-icon-button');
    expect(button).toHaveAttribute('type', 'button');
    expect(button).toHaveAttribute('data-tone', 'danger');
    await userEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('Spinner', () => {
  it('es decorativo por defecto (lo acompaña un texto)', () => {
    const { container } = render(<Spinner />);
    expect(container.querySelector('svg.bv-spinner')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('solo, anuncia su etiqueta', () => {
    render(<Spinner label="Cargando" />);
    expect(screen.getByRole('status', { name: 'Cargando' })).toBeInTheDocument();
  });
});
