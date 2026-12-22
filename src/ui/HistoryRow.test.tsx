import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { RmEntry } from '../domain/models';
import { HistoryRow } from './HistoryRow';

const entry: RmEntry = {
  id: 'e1',
  rmKg: 157.5,
  reps: null,
  date: '2026-03-14',
  comment: null,
  createdAt: 1,
};

describe('HistoryRow', () => {
  it('es un botón con fecha y valor en es-AR', () => {
    render(
      <HistoryRow
        entry={entry}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
    expect(screen.getByText('14/03/2026')).toHaveClass('bv-num');
    expect(screen.getByText('157,5')).toHaveTextContent('157,5 kg');
  });

  it('aria-pressed refleja la selección', () => {
    const { rerender } = render(
      <HistoryRow
        entry={entry}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'false');
    rerender(
      <HistoryRow entry={entry} gimnastico={false} current={false} selected onSelect={() => {}} />,
    );
    expect(screen.getByRole('button')).toHaveAttribute('aria-pressed', 'true');
  });

  it('tocarlo avisa con el registro elegido', async () => {
    const onSelect = vi.fn();
    render(
      <HistoryRow
        entry={entry}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={onSelect}
      />,
    );
    await userEvent.click(screen.getByRole('button'));
    expect(onSelect).toHaveBeenCalledWith(entry);
  });

  it('el vigente lleva el badge "Vigente"; los demás no', () => {
    const { rerender } = render(
      <HistoryRow entry={entry} gimnastico={false} current selected={false} onSelect={() => {}} />,
    );
    expect(screen.getByText('Vigente')).toHaveClass('bv-badge');
    rerender(
      <HistoryRow
        entry={entry}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(screen.queryByText('Vigente')).not.toBeInTheDocument();
  });

  it('USO-A9: muestra la diferencia con el anterior si hay con qué comparar', () => {
    const props = { entry, gimnastico: false, current: false, selected: false };
    const { rerender } = render(<HistoryRow {...props} change={2.5} onSelect={() => {}} />);
    // En el nombre del botón va separada del valor.
    expect(screen.getByRole('button')).toHaveAccessibleName(/157,5 ?kg \+2,5\skg/);
    expect(screen.getByText('+2,5\u00a0kg', { normalizer: (text) => text })).toHaveClass(
      'bv-hrow__change',
    );
    rerender(<HistoryRow {...props} change={0} onSelect={() => {}} />);
    expect(screen.getByText('igual')).toBeInTheDocument();
    rerender(<HistoryRow {...props} change={null} onSelect={() => {}} />);
    expect(document.querySelector('.bv-hrow__change')).toBeNull();
  });

  it('muestra el comentario si hay', () => {
    render(
      <HistoryRow
        entry={{ ...entry, comment: 'con cinturón' }}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText('con cinturón')).toHaveClass('bv-hrow__comment');
  });

  it('en gimnásticos muestra reps, o "— reps" si el registro no tiene', () => {
    const { rerender } = render(
      <HistoryRow
        entry={{ ...entry, rmKg: null, reps: 12 }}
        gimnastico
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText('12')).toHaveTextContent('12 reps');
    // REG-A9 y EJE-A16: un registro en kg visto en modo gimnástico no tiene reps.
    rerender(
      <HistoryRow entry={entry} gimnastico current={false} selected={false} onSelect={() => {}} />,
    );
    expect(screen.getByText('—')).toHaveTextContent('— reps');
    expect(screen.queryByText(/157,5/)).not.toBeInTheDocument();
  });

  it('en modo común un registro sin kg muestra "— kg"', () => {
    render(
      <HistoryRow
        entry={{ ...entry, rmKg: null, reps: 12 }}
        gimnastico={false}
        current={false}
        selected={false}
        onSelect={() => {}}
      />,
    );
    expect(screen.getByText('—')).toHaveTextContent('— kg');
  });
});
