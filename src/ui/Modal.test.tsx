import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { pressEscape } from '../test/dialog';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

function dialogEl() {
  const el = document.querySelector('dialog');
  if (!el) throw new Error('sin <dialog>');
  return el;
}

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Ver técnica
      </button>
      <Modal
        open={open}
        title="Back squat"
        onClose={() => {
          setOpen(false);
          onClose();
        }}
      >
        <p>Imagen de la técnica</p>
      </Modal>
    </>
  );
}

describe('Modal', () => {
  it('cerrado no muestra nada', () => {
    render(<Harness />);
    expect(dialogEl().open).toBe(false);
    expect(screen.queryByText('Imagen de la técnica')).toBeNull();
  });

  it('abre como modal nativo, nombrado por su título', async () => {
    const showModal = vi.spyOn(HTMLDialogElement.prototype, 'showModal');
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Ver técnica' }));
    expect(showModal).toHaveBeenCalledOnce();
    const dialog = screen.getByRole('dialog', { name: 'Back squat' });
    // El <dialog> nativo ya es modal: sin role ni aria-modal agregados a mano.
    expect(dialog).not.toHaveAttribute('role');
    expect(dialog).not.toHaveAttribute('aria-modal');
    expect(screen.getByText('Imagen de la técnica')).toBeInTheDocument();
  });

  it('cierra con el botón Cerrar', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ver técnica' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialogEl().open).toBe(false);
  });

  it('cierra con Escape una sola vez', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ver técnica' }));
    act(() => pressEscape(dialogEl()));
    expect(onClose).toHaveBeenCalledOnce();
    expect(dialogEl().open).toBe(false);
  });

  it('cierra tocando el velo, no tocando el panel', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ver técnica' }));
    await userEvent.click(screen.getByText('Imagen de la técnica'));
    expect(onClose).not.toHaveBeenCalled();
    const veil = dialogEl().querySelector('.bv-modal');
    if (!veil) throw new Error('sin velo');
    await userEvent.click(veil);
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('arrastrar desde el panel y soltar en el velo no cierra', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ver técnica' }));
    const veil = dialogEl().querySelector('.bv-modal') as HTMLElement;
    fireEvent.pointerDown(screen.getByText('Imagen de la técnica'));
    fireEvent.click(veil);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('si el padre lo cierra, no avisa onClose de vuelta', () => {
    const onClose = vi.fn();
    const { rerender } = render(
      <Modal open title="X" onClose={onClose}>
        a
      </Modal>,
    );
    rerender(
      <Modal open={false} title="X" onClose={onClose}>
        a
      </Modal>,
    );
    expect(dialogEl().open).toBe(false);
    expect(onClose).not.toHaveBeenCalled();
  });
});

function Confirm(props: { loading?: boolean; onConfirm?: () => void; onCancel?: () => void }) {
  return (
    <ConfirmDialog
      open
      title="¿Eliminar «Back squat»?"
      message="Se borra el ejercicio con todo su historial. No se puede deshacer."
      confirmLabel="Eliminar"
      loading={props.loading ?? false}
      onConfirm={props.onConfirm ?? (() => {})}
      onCancel={props.onCancel ?? (() => {})}
    />
  );
}

describe('ConfirmDialog', () => {
  it('describe qué se pierde y enfoca la acción segura', () => {
    render(<Confirm />);
    const dialog = screen.getByRole('dialog', { name: '¿Eliminar «Back squat»?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borra el ejercicio con todo su historial. No se puede deshacer.',
    );
    expect(screen.getByRole('button', { name: 'Cancelar' })).toHaveFocus();
  });

  it('cancelar a la izquierda (secondary) y la acción real danger a la derecha', () => {
    render(<Confirm />);
    const buttons = [...dialogEl().querySelectorAll('.bv-modal__actions button')];
    expect(buttons.map((b) => b.textContent)).toEqual(['Cancelar', 'Eliminar']);
    expect(buttons[0]).toHaveAttribute('data-variant', 'secondary');
    expect(buttons[1]).toHaveAttribute('data-variant', 'danger');
  });

  it('confirmar y cancelar avisan a quien corresponde', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Confirm onConfirm={onConfirm} onCancel={onCancel} />);
    await userEvent.click(screen.getByRole('button', { name: 'Eliminar' }));
    expect(onConfirm).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('en carga no se confirma dos veces ni se descarta', async () => {
    const onConfirm = vi.fn();
    const onCancel = vi.fn();
    render(<Confirm loading onConfirm={onConfirm} onCancel={onCancel} />);
    const confirm = screen.getByRole('button', { name: 'Eliminar' });
    expect(confirm).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(confirm);
    await userEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    act(() => pressEscape(dialogEl()));
    await userEvent.click(dialogEl().querySelector('.bv-modal') as HTMLElement);
    expect(onConfirm).not.toHaveBeenCalled();
    expect(onCancel).not.toHaveBeenCalled();
    expect(dialogEl().open).toBe(true);
  });
});
