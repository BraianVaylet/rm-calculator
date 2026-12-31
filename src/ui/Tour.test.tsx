import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it } from 'vitest';
import { pressEscape } from '../test/dialog';
import { Tour, type TourStep } from './Tour';

// Spec 019 (COM-A14..A16). El lugar del globo, en tourPlacement.test.ts; que se vea, el foco que
// vuelve y el desplazamiento, en e2e/tour.spec.ts.

const STEPS: TourStep[] = [
  { target: 'uno', title: 'La marca', text: 'Tu última marca.' },
  { target: 'no-esta', title: 'Lo que no hay', text: 'Nunca se ve.' },
  { target: 'dos', title: 'El disco', text: 'Cuánto cargar.' },
  { target: 'tres', title: 'El historial', text: 'Todas tus marcas.' },
];

function Page() {
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={toggle} type="button" onClick={() => setOpen(true)}>
        Abrir
      </button>
      <p data-tour="uno">Uno</p>
      <p data-tour="dos">Dos</p>
      <p data-tour="tres">Tres</p>
      {open && <Tour steps={STEPS} toggleRef={toggle} onClose={() => setOpen(false)} />}
    </>
  );
}

async function start() {
  const user = userEvent.setup();
  render(<Page />);
  await user.click(screen.getByRole('button', { name: 'Abrir' }));
  return { user, dialog: screen.getByRole('dialog') as HTMLDialogElement };
}

const button = (name: string) => screen.getByRole('button', { name });

describe('Tour (spec 019)', () => {
  it('COM-A14: un globo con título, texto y cuántos quedan', async () => {
    const { dialog } = await start();
    expect(dialog).toHaveAccessibleName('La marca');
    expect(dialog).toHaveAccessibleDescription('Tu última marca.');
    expect(dialog).toHaveTextContent('1 de 3');
    expect(button('Siguiente')).toHaveFocus();
    expect(button('Cerrar tutorial')).toBeInTheDocument();
  });

  it('COM-A15, A16: un toque en cualquier lado avanza, salteando lo que no está', async () => {
    const { user, dialog } = await start();
    await user.click(dialog);
    expect(dialog).toHaveAccessibleName('El disco');
    expect(dialog).toHaveTextContent('2 de 3');
    await user.click(screen.getByText('Cuánto cargar.'));
    expect(dialog).toHaveAccessibleName('El historial');
  });

  it('COM-A15: «Siguiente» avanza de a uno con el teclado, y «Listo» cierra', async () => {
    const { user, dialog } = await start();
    await user.keyboard('{Enter}');
    expect(dialog).toHaveAccessibleName('El disco');
    expect(button('Siguiente')).toHaveFocus();
    await user.keyboard('{Enter}');
    expect(dialog).toHaveAccessibleName('El historial');
    await user.click(button('Listo'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('COM-A15: el toque en el último cierra', async () => {
    const { user, dialog } = await start();
    for (let i = 0; i < 3; i++) await user.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('COM-A15: la cruz cierra sin avanzar, y al abrir de nuevo empieza por el primero', async () => {
    const { user, dialog } = await start();
    await user.click(dialog);
    await user.click(button('Cerrar tutorial'));
    expect(screen.queryByRole('dialog')).toBeNull();
    await user.click(button('Abrir'));
    expect(screen.getByRole('dialog')).toHaveAccessibleName('La marca');
  });

  it('COM-A15: Escape cierra', async () => {
    const { dialog } = await start();
    act(() => pressEscape(dialog));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('COM-A15: lo que cambia se anuncia', async () => {
    await start();
    expect(screen.getByText('Tu última marca.').closest('[aria-live="polite"]')).not.toBeNull();
  });
});
