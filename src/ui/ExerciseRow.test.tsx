import { render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { describe, expect, it } from 'vitest';
import type { ExerciseListItem } from '../domain/models';
import { ExerciseRow } from './ExerciseRow';

function inRouter(element: ReactNode) {
  const router = createMemoryRouter([{ path: '*', element }]);
  return render(<RouterProvider router={router} />);
}

const base: ExerciseListItem = {
  id: 'ex1',
  name: 'Back squat',
  gimnastico: false,
  observacion: null,
  dolor: false,
  currentRm: { rmKg: 112.5, date: '2026-06-10' },
  currentReps: null,
  source: 'own',
  orphaned: false,
  addedAt: null,
};

describe('ExerciseRow', () => {
  it('toda la fila es un link al detalle del ejercicio', () => {
    inRouter(<ExerciseRow item={base} />);
    const link = screen.getByRole('link');
    expect(link).toHaveAttribute('href', '/exercises/ex1');
    expect(link).toHaveClass('bv-row');
    expect(within(link).getByText('Back squat')).toBeInTheDocument();
  });

  it('USO-A11: con `isNew` lleva el tag «Nuevo»', () => {
    const item = { ...base, currentRm: null, source: 'catalog' as const };
    const { unmount } = inRouter(<ExerciseRow item={item} isNew />);
    expect(screen.getByText('Nuevo')).toHaveClass('bv-badge');
    unmount();
    inRouter(<ExerciseRow item={item} />);
    expect(screen.queryByText('Nuevo')).toBeNull();
  });

  it('EJE-A5: cada fila dice de quién es: «Propio» el del atleta, «Box» el de la profe', () => {
    const { unmount } = inRouter(<ExerciseRow item={base} />);
    expect(screen.getByText('Propio')).toHaveClass('bv-badge');
    expect(screen.getByText('Propio').querySelector('svg')).toBeInTheDocument();
    expect(screen.queryByText('Box')).toBeNull();
    unmount();
    inRouter(<ExerciseRow item={{ ...base, source: 'catalog' }} />);
    expect(screen.getByText('Box')).toHaveClass('bv-badge');
    expect(screen.queryByText('Propio')).toBeNull();
  });

  it('EJE-A5: nombre con los íconos al lado, después la fecha y al final los tags', () => {
    const item = {
      ...base,
      source: 'catalog' as const,
      dolor: true,
      observacion: 'Cuidar rodilla',
    };
    inRouter(<ExerciseRow item={item} isNew />);
    const lines = [...(screen.getByRole('link').firstElementChild?.children ?? [])];
    const read = (line?: Element) =>
      [...(line?.children ?? [])].map((c) => c.getAttribute('aria-label') ?? c.textContent);
    expect(lines).toHaveLength(3);
    expect(read(lines[0])).toEqual(['Back squat', 'Genera dolor', 'Tiene observación']);
    expect(lines[1]).toHaveTextContent(/^RM del 10\/06\/2026$/);
    expect(lines[2]).toHaveClass('bv-row__tags');
    expect(read(lines[2])).toEqual(['Box', 'Nuevo']);
  });

  it('EJE-A5: el renglón de tags está siempre, también sin marca y si la profe lo borró', () => {
    for (const item of [
      { ...base, currentRm: null },
      { ...base, source: 'catalog' as const, orphaned: true },
    ]) {
      const { container, unmount } = inRouter(<ExerciseRow item={item} />);
      expect(container.querySelector('.bv-row__tags .bv-badge')).toBeInTheDocument();
      unmount();
    }
  });

  it('muestra el RM vigente en es-AR, en cifra tabular, con su fecha', () => {
    inRouter(<ExerciseRow item={base} />);
    const value = screen.getByText('112,5');
    expect(value).toHaveClass('bv-row__value', 'bv-num');
    expect(value).toHaveTextContent('112,5 kg');
    expect(screen.getByText('RM del 10/06/2026')).toBeInTheDocument();
  });

  it('en gimnásticos muestra las reps y "Marca del"', () => {
    inRouter(
      <ExerciseRow
        item={{
          ...base,
          gimnastico: true,
          currentRm: null,
          currentReps: { reps: 12, date: '2026-04-28' },
        }}
      />,
    );
    expect(screen.getByText('12')).toHaveTextContent('12 reps');
    expect(screen.getByText('Marca del 28/04/2026')).toBeInTheDocument();
  });

  it('sin marca vigente dice "Sin RM" o "Sin marca" y no muestra fecha', () => {
    const { unmount } = inRouter(<ExerciseRow item={{ ...base, currentRm: null }} />);
    expect(screen.getByText('Sin RM')).toBeInTheDocument();
    expect(screen.queryByText(/RM del/)).not.toBeInTheDocument();
    unmount();

    inRouter(<ExerciseRow item={{ ...base, gimnastico: true, currentRm: null }} />);
    expect(screen.getByText('Sin marca')).toBeInTheDocument();
    expect(screen.queryByText(/Marca del/)).not.toBeInTheDocument();
  });

  it('el modo manda: un gimnástico con RM en kg muestra la marca en reps', () => {
    // EJE-A16: cambiar el modo no reescribe registros; solo cambia la vista.
    inRouter(<ExerciseRow item={{ ...base, gimnastico: true }} />);
    expect(screen.getByText('Sin marca')).toBeInTheDocument();
    expect(screen.queryByText('112,5')).not.toBeInTheDocument();
  });

  it('los flags de dolor y observación tienen nombre accesible', () => {
    inRouter(<ExerciseRow item={{ ...base, dolor: true, observacion: 'Cuidar rodilla' }} />);
    expect(screen.getByRole('img', { name: 'Genera dolor' })).toBeInTheDocument();
    expect(screen.getByRole('img', { name: 'Tiene observación' })).toBeInTheDocument();
  });

  it('CAT-A14: un huérfano dice "Eliminado por el profe" en lugar de la fecha y conserva su marca', () => {
    inRouter(<ExerciseRow item={{ ...base, source: 'catalog', orphaned: true }} />);
    expect(screen.getByText('Eliminado por el profe')).toBeInTheDocument();
    expect(screen.queryByText(/RM del/)).not.toBeInTheDocument();
    expect(screen.getByText('112,5')).toHaveTextContent('112,5 kg');
  });

  it('CAT-A8: uno del catálogo sin marcas dice "Sin RM", como uno propio', () => {
    inRouter(<ExerciseRow item={{ ...base, source: 'catalog', currentRm: null }} />);
    expect(screen.getByText('Sin RM')).toBeInTheDocument();
    expect(screen.queryByText('Eliminado por el profe')).not.toBeInTheDocument();
  });

  it('sin flags no muestra íconos con nombre', () => {
    inRouter(<ExerciseRow item={base} />);
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});
