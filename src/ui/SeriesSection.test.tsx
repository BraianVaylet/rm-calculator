import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useRef, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { prepareSerie } from '../domain/commands';
import { AppError } from '../domain/errors';
import { formatDate, todayLocal } from '../domain/format';
import type { SerieInput } from '../domain/schemas';
import type { Serie } from '../domain/series';
import { SeriesSection } from './SeriesSection';

const DAY = '2026-12-22';
const serie = (id: string, reps: number, kg: number, date = DAY): Serie => ({
  id,
  reps,
  kg,
  date,
});

type HostProps = {
  initial: Serie[];
  rmKg: number;
  added: (input: SerieInput) => void;
  onSaveAsRm: () => void;
};

/** La sección sobre una lista en memoria: valida como el repositorio y se actualiza al escribir. */
function Host({ initial, rmKg, added, onSaveAsRm }: HostProps) {
  const [series, setSeries] = useState(initial);
  const writes = useRef(0);
  return (
    <SeriesSection
      rmKg={rmKg}
      series={series}
      add={async (input) => {
        const data = prepareSerie(input);
        added(input);
        writes.current += 1;
        const id = `n${writes.current}`;
        setSeries((prev) => [...prev, { id, ...data }]);
        return id;
      }}
      remove={async (gone) => setSeries((prev) => prev.filter(({ id }) => id !== gone.id))}
      onSaveAsRm={onSaveAsRm}
    />
  );
}

function setup(initial: Serie[] = [], { rmKg = 100 }: { rmKg?: number } = {}) {
  const added = vi.fn<(input: SerieInput) => void>();
  const onSaveAsRm = vi.fn();
  render(<Host initial={initial} rmKg={rmKg} added={added} onSaveAsRm={onSaveAsRm} />);
  return { user: userEvent.setup(), added, onSaveAsRm };
}

const toggle = () => screen.getByRole('button', { name: /^Mis Series/ });
const repsField = () => screen.getByLabelText('Repeticiones');
const kgField = () => screen.getByLabelText('Carga (kg)');
const addButton = () => screen.getByRole('button', { name: 'Agregar serie' });
const list = () => screen.getByRole('list', { name: 'Series cargadas' });
const rows = () => within(list()).getAllByRole('listitem');

async function open(user: ReturnType<typeof userEvent.setup>) {
  await user.click(toggle());
}

describe('SeriesSection: plegado (SER-A1)', () => {
  it('SER-A1: arranca cerrada, y el encabezado la abre y la cierra', async () => {
    const { user } = setup();
    expect(toggle()).toHaveAccessibleName('Mis Series');
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(repsField()).not.toBeVisible();
    await open(user);
    expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    expect(toggle()).toHaveAttribute('aria-controls', expect.stringMatching(/./));
    expect(repsField()).toBeVisible();
    await user.click(toggle());
    expect(repsField()).not.toBeVisible();
  });

  it('SER-A1: con series, el encabezado dice cuántas', () => {
    setup([serie('a', 5, 80), serie('b', 3, 90), serie('c', 2, 95)]);
    expect(toggle()).toHaveAccessibleName('Mis Series · 3');
  });
});

describe('SeriesSection: cargar (SER-A3, A4, A6)', () => {
  it('SER-A3: dos campos con sus ayudas y el teclado que corresponde', async () => {
    const { user } = setup();
    await open(user);
    expect(repsField()).toHaveAttribute('placeholder', 'Ej: 5');
    expect(repsField()).toHaveAttribute('inputmode', 'numeric');
    expect(repsField()).toHaveAttribute('enterkeyhint', 'next');
    expect(kgField()).toHaveAttribute('placeholder', 'Ej: 80');
    expect(kgField()).toHaveAttribute('inputmode', 'decimal');
    expect(kgField()).toHaveAttribute('enterkeyhint', 'done');
    // Todavía sin series: no hay lista vacía.
    expect(screen.queryByRole('list')).toBeNull();
  });

  it('SER-A3, A4: agrega con la fecha de hoy, primera en la lista, y deja todo listo para otra', async () => {
    const { user, added } = setup([serie('a', 5, 80)]);
    await open(user);
    await user.type(repsField(), '3');
    await user.type(kgField(), '82,5');
    await user.click(addButton());

    expect(added).toHaveBeenCalledExactlyOnceWith({ reps: 3, kg: 82.5, date: todayLocal() });
    expect(rows()).toHaveLength(2);
    expect(rows()[0]).toHaveTextContent('3 × 82,5 kg');
    expect(rows()[0]).toHaveTextContent(formatDate(todayLocal()));
    expect(rows()[1]).toHaveTextContent('5 × 80 kg');
    expect(rows()[1]).toHaveTextContent('22/12/2026');
    expect(repsField()).toHaveValue('');
    expect(kgField()).toHaveValue('');
    expect(repsField()).toHaveFocus();
    expect(screen.getByRole('status')).toHaveTextContent('Serie agregada.');
    expect(toggle()).toHaveAccessibleName('Mis Series · 2');
  });

  it('SER-A4: se pueden cargar dos iguales, y el segundo anuncio es un nodo nuevo', async () => {
    const { user } = setup();
    await open(user);
    await user.type(repsField(), '5');
    await user.type(kgField(), '80{Enter}');
    const first = screen.getByText('Serie agregada.');
    await user.type(repsField(), '5');
    // Al volver a escribir, el anuncio anterior se va.
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
    await user.type(kgField(), '80{Enter}');
    expect(rows()).toHaveLength(2);
    // Un lector de pantalla no repite un texto que no cambió.
    expect(screen.getByText('Serie agregada.')).not.toBe(first);
  });

  it('SER-A3: «Siguiente» en Repeticiones pasa a la carga sin enviar', async () => {
    const { user, added } = setup();
    await open(user);
    await user.type(repsField(), '5{Enter}');
    expect(kgField()).toHaveFocus();
    expect(added).not.toHaveBeenCalled();
    expect(repsField()).not.toHaveAttribute('aria-invalid');
  });

  it('SER-A3: informa los dos errores juntos, con el foco en el primero', async () => {
    const { user, added } = setup();
    await open(user);
    await user.click(addButton());
    expect(repsField()).toHaveAccessibleDescription('Ingresá un número entero mayor a 0');
    expect(kgField()).toHaveAccessibleDescription('Ingresá un número mayor a 0');
    expect(repsField()).toHaveFocus();
    expect(added).not.toHaveBeenCalled();
  });

  it('SER-A3: hasta 1000 en los dos; lo tipeado queda para corregir', async () => {
    const { user, added } = setup();
    await open(user);
    await user.type(repsField(), '5');
    await user.type(kgField(), '1000,5{Enter}');
    expect(kgField()).toHaveAccessibleDescription('Valor fuera de rango');
    expect(kgField()).toHaveFocus();
    expect(repsField()).not.toHaveAttribute('aria-invalid');
    expect(repsField()).toHaveValue('5');
    expect(added).not.toHaveBeenCalled();
  });

  it('doble toque: agrega una sola y el segundo no marca errores en los campos recién vacíos', async () => {
    const { user, added } = setup();
    await open(user);
    await user.type(repsField(), '5');
    await user.type(kgField(), '80');
    await user.dblClick(addButton());
    await user.click(addButton());
    expect(added).toHaveBeenCalledTimes(1);
    expect(repsField()).not.toHaveAttribute('aria-invalid');
    expect(repsField()).toHaveFocus();
  });

  it('un error que no es de un campo se muestra arriba y no borra lo tipeado', async () => {
    render(
      <SeriesSection
        rmKg={100}
        series={[]}
        add={() => Promise.reject(new AppError('ERROR'))}
        remove={vi.fn()}
        onSaveAsRm={vi.fn()}
      />,
    );
    const user = userEvent.setup();
    await open(user);
    await user.type(repsField(), '5');
    await user.type(kgField(), '80{Enter}');
    expect(await screen.findByRole('alert')).toHaveTextContent(new AppError('ERROR').message);
    expect(repsField()).toHaveValue('5');
  });

  it('SER-A6: con 20, el aviso ocupa el lugar del formulario; al llegar, se lleva el foco', async () => {
    const { user } = setup(Array.from({ length: 19 }, (_, i) => serie(`s${i}`, 5, 80)));
    const full = 'Llegaste a las 20 series de este RM. Borrá una para agregar otra.';
    await open(user);
    expect(screen.queryByText(full)).toBeNull();
    await user.type(repsField(), '5');
    await user.type(kgField(), '80{Enter}');
    expect(screen.getByText(full)).toHaveFocus();
    expect(screen.queryByLabelText('Repeticiones')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Agregar serie' })).toBeNull();
    expect(rows()).toHaveLength(20);
  });
});

describe('SeriesSection: borrar (SER-A5)', () => {
  const trash = (text: string) =>
    screen.getByRole('button', { name: `Borrar serie de ${text}\u00a0kg` });

  it('SER-A5: confirma con la serie y la fecha, la borra, lo anuncia y no pierde el foco', async () => {
    const { user } = setup([serie('a', 5, 80), serie('b', 3, 90)]);
    await open(user);
    await user.click(trash('5 × 80'));
    const dialog = screen.getByRole('dialog', { name: '¿Borrar esta serie?' });
    expect(dialog).toHaveAccessibleDescription(
      'Se borra la serie de 5 × 80\u00a0kg del 22/12/2026.',
    );
    await user.click(within(dialog).getByRole('button', { name: 'Borrar' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(rows()).toHaveLength(1);
    expect(rows()[0]).toHaveTextContent('3 × 90 kg');
    expect(screen.getByRole('status')).toHaveTextContent('Serie borrada.');
    // El tacho ya no está: el foco vuelve al encabezado de la sección.
    expect(toggle()).toHaveFocus();
    expect(toggle()).toHaveAccessibleName('Mis Series · 1');
  });

  it('cancelar no borra', async () => {
    const { user } = setup([serie('a', 5, 80)]);
    await open(user);
    await user.click(trash('5 × 80'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancelar' }));
    expect(rows()).toHaveLength(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('SER-A6: borrar una de 20 devuelve el formulario', async () => {
    const { user } = setup(Array.from({ length: 20 }, (_, i) => serie(`s${i}`, i + 1, 80)));
    await open(user);
    await user.click(trash('20 × 80'));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }));
    expect(repsField()).toBeVisible();
    expect(rows()).toHaveLength(19);
  });
});

describe('SeriesSection: tu RM estimado subió (SER-A11, A12)', () => {
  const risen = 'Tu RM estimado subió a 102,86\u00a0kg por tu serie de 2 × 100\u00a0kg.';
  const notice = () => screen.queryByText(/^Tu RM estimado subió/);
  const saveButton = () => screen.queryByRole('button', { name: 'Guardar como RM' });

  it('SER-A11: se ve con la sección cerrada, y vale la serie que da más', () => {
    setup([serie('a', 1, 100.5), serie('b', 2, 100), serie('c', 5, 80)]);
    expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    expect(notice()).toBeVisible();
    expect(notice()?.textContent).toBe(risen);
    expect(saveButton()).toBeVisible();
    // Quien llega al botón con un lector de pantalla sabe de qué RM se trata.
    expect(saveButton()).toHaveAccessibleDescription(risen);
  });

  it('SER-A11: sin series que lo superen en 0,5 kg, o de más de 10 repeticiones, no hay aviso', () => {
    setup([serie('a', 5, 80), serie('b', 3, 90), serie('c', 1, 100.4), serie('d', 20, 60)]);
    expect(notice()).toBeNull();
    expect(saveButton()).toBeNull();
  });

  it('SER-A11: al agregar la serie que lo dispara, además se anuncia; con otra que no, solo la carga', async () => {
    const { user } = setup();
    await open(user);
    await user.type(repsField(), '2');
    await user.type(kgField(), '100{Enter}');
    expect(screen.getByRole('status').textContent).toBe(`Serie agregada. ${risen}`);
    expect(notice()).toBeVisible();

    await user.type(repsField(), '5');
    await user.type(kgField(), '80{Enter}');
    expect(screen.getByRole('status').textContent).toBe('Serie agregada.');
    expect(notice()).toBeVisible();
  });

  it('SER-A12: «Guardar como RM» manda el estimado, la fecha de hoy y el comentario; borrar la serie lo quita', async () => {
    const { user, onSaveAsRm } = setup([serie('a', 2, 100, '2026-12-20')]);
    await user.click(saveButton() as HTMLElement);
    expect(onSaveAsRm).toHaveBeenCalledExactlyOnceWith({
      rmKg: 102.86,
      date: todayLocal(),
      comment: 'Estimado con 100 kg × 2 reps',
    });

    await open(user);
    await user.click(screen.getByRole('button', { name: /^Borrar serie/ }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Borrar' }));
    expect(notice()).toBeNull();
  });
});
