import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { RmWithSeries } from '../domain/series';
import { HistoryRow } from './HistoryRow';

const entry: RmWithSeries = {
  id: 'e1',
  rmKg: 157.5,
  reps: null,
  date: '2026-03-14',
  comment: null,
  createdAt: 1,
  series: [],
};
const serie = (id: string, reps: number, kg: number) => ({ id, reps, kg, date: '2026-03-20' });
const row = (props: Partial<Parameters<typeof HistoryRow>[0]> = {}) => (
  <HistoryRow entry={entry} gimnastico={false} current={false} {...props} />
);

describe('HistoryRow', () => {
  it('muestra fecha y valor en es-AR', () => {
    render(row());
    expect(screen.getByText('14/03/2026')).toHaveClass('bv-num');
    expect(screen.getByText('157,5')).toHaveTextContent('157,5 kg');
  });

  it('el vigente lleva el badge "Vigente"; los demás no', () => {
    const { rerender } = render(row({ current: true }));
    expect(screen.getByText('Vigente')).toHaveClass('bv-badge');
    rerender(row());
    expect(screen.queryByText('Vigente')).not.toBeInTheDocument();
  });

  it('USO-A9: muestra la diferencia con el anterior si hay con qué comparar', () => {
    const { rerender } = render(row({ change: 2.5 }));
    expect(screen.getByText('+2,5\u00a0kg', { normalizer: (text) => text })).toHaveClass(
      'bv-hrow__change',
    );
    rerender(row({ change: 0 }));
    expect(screen.getByText('igual')).toBeInTheDocument();
    rerender(row({ change: null }));
    expect(document.querySelector('.bv-hrow__change')).toBeNull();
  });

  it('muestra el comentario si hay', () => {
    render(row({ entry: { ...entry, comment: 'con cinturón' } }));
    expect(screen.getByText('con cinturón')).toHaveClass('bv-hrow__comment');
  });

  it('en gimnásticos muestra reps, o "— reps" si el registro no tiene', () => {
    const { rerender } = render(
      row({ gimnastico: true, entry: { ...entry, rmKg: null, reps: 12 } }),
    );
    expect(screen.getByText('12')).toHaveTextContent('12 reps');
    // REG-A9 y EJE-A16: un registro en kg visto en modo gimnástico no tiene reps.
    rerender(row({ gimnastico: true }));
    expect(screen.getByText('—')).toHaveTextContent('— reps');
    expect(screen.queryByText(/157,5/)).not.toBeInTheDocument();
  });

  it('en modo común un registro sin kg muestra "— kg"', () => {
    render(row({ entry: { ...entry, rmKg: null, reps: 12 } }));
    expect(screen.getByText('—')).toHaveTextContent('— kg');
  });
});

describe('HistoryRow: series del RM (SER-A8)', () => {
  const withSeries: RmWithSeries = {
    ...entry,
    series: [serie('a', 5, 80), serie('b', 3, 90), serie('c', 2, 100)],
  };

  it('SER-A8: sin series no se puede tocar', () => {
    render(row());
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/serie/)).toBeNull();
  });

  it('SER-A8: con series dice cuántas y las despliega de la más nueva a la más vieja, sin tacho', async () => {
    const user = userEvent.setup();
    render(row({ entry: withSeries, change: 2.5 }));
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
    // Cada dato separado: es el nombre que lee el lector de pantalla.
    expect(button).toHaveAccessibleName(/^14\/03\/2026 3 series 157,5 ?kg \+2,5\skg$/);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'true');
    const list = screen.getByRole('list', { name: 'Series del RM del 14/03/2026' });
    expect(document.getElementById(button.getAttribute('aria-controls') ?? '')).toContainElement(
      list,
    );
    const rows = within(list).getAllByRole('listitem');
    expect(rows.map((item) => item.firstElementChild?.textContent)).toEqual([
      '2 × 100\u00a0kg',
      '3 × 90\u00a0kg',
      '5 × 80\u00a0kg',
    ]);
    expect(rows[0]).toHaveTextContent('20/03/2026');
    expect(within(list).queryByRole('button')).toBeNull();

    await user.click(button);
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('SER-A8: con una dice «1 serie»', () => {
    render(row({ entry: { ...entry, series: [serie('a', 5, 80)] } }));
    expect(screen.getByRole('button')).toHaveTextContent('1 serie');
  });

  it('en modo gimnástico las series no se ven', () => {
    render(row({ gimnastico: true, entry: withSeries }));
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/serie/)).toBeNull();
  });

  it('las acciones van al costado de la fila, y las series debajo de las dos', async () => {
    render(row({ entry: withSeries, actions: <button type="button">Editar</button> }));
    const toggle = screen.getByRole('button', { name: /3 series/ });
    const action = screen.getByRole('button', { name: 'Editar' });
    expect(toggle.parentElement).toBe(action.parentElement);
    await userEvent.click(toggle);
    expect(toggle.parentElement).not.toContainElement(screen.getByRole('list'));
  });
});
