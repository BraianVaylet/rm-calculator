import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { RmEntry } from '../domain/models';
import { SAVED_NOTICE_MS, SavedNotice, savedMessage } from './SavedNotice';

// USO-A7: confirma lo guardado y lo compara con la marca anterior por fecha.

const mark = (id: string, date: string, value: number | null, gimnastico = false): RmEntry => ({
  id,
  date,
  rmKg: gimnastico ? null : value,
  reps: gimnastico ? value : null,
  comment: null,
  createdAt: 1,
});

describe('savedMessage (USO-A7)', () => {
  const old = mark('old', '2026-11-01', 100);

  it.each<[string, RmEntry[], boolean, string]>([
    [
      'sube',
      [mark('new', '2026-12-01', 102.5), old],
      false,
      'Guardado: +2,5\u00a0kg contra tu marca anterior.',
    ],
    [
      'baja',
      [mark('new', '2026-12-01', 87.5), old],
      false,
      'Guardado: −12,5\u00a0kg contra tu marca anterior.',
    ],
    [
      'igual',
      [mark('new', '2026-12-01', 100), old],
      false,
      'Guardado: igual que tu marca anterior.',
    ],
    ['primera', [mark('new', '2026-12-01', 100)], false, 'Guardado. Es tu primera marca.'],
    [
      'gimnástico',
      [mark('new', '2026-12-01', 12, true), mark('old', '2026-11-01', 8, true)],
      true,
      'Guardado: +4\u00a0reps contra tu marca anterior.',
    ],
    [
      'gimnástico sin reps',
      [mark('new', '2026-12-01', null, true), mark('old', '2026-11-01', 8, true)],
      true,
      'Guardado.',
    ],
    [
      'más vieja que todas: no hay anterior',
      [mark('later', '2026-12-01', 110), mark('new', '2026-10-01', 90)],
      false,
      'Guardado.',
    ],
  ])('%s', (_case, entries, gimnastico, expected) => {
    expect(savedMessage(entries, 'new', gimnastico)).toBe(expected);
  });

  it('mientras el registro no está en la lista no hay aviso', () => {
    expect(savedMessage([old], 'new', false)).toBeNull();
  });
});

describe('SavedNotice (USO-A7)', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('la región de estado está siempre: el lector anuncia el texto cuando aparece', () => {
    const { rerender } = render(<SavedNotice text={null} onExpire={() => {}} />);
    const status = screen.getByRole('status');
    expect(status).toBeEmptyDOMElement();
    rerender(<SavedNotice text="Guardado." onExpire={() => {}} />);
    expect(screen.getByRole('status')).toBe(status);
    expect(status).toHaveTextContent('Guardado.');
  });

  it('avisa que terminó a los 6 segundos, no antes', () => {
    const onExpire = vi.fn();
    render(<SavedNotice text="Guardado." onExpire={onExpire} />);
    act(() => vi.advanceTimersByTime(SAVED_NOTICE_MS - 1));
    expect(onExpire).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(1));
    expect(onExpire).toHaveBeenCalledTimes(1);
    expect(SAVED_NOTICE_MS).toBe(6000);
  });

  describe('con el ofrecimiento de compartir (COM-A5)', () => {
    const offer = { question: '¿Compartís tu nuevo RM?', onAccept: vi.fn(), onDecline: vi.fn() };

    it('suma la pregunta y las dos respuestas, y no se va solo', () => {
      const onExpire = vi.fn();
      render(<SavedNotice text="Guardado." onExpire={onExpire} offer={offer} />);
      expect(screen.getByRole('status')).toHaveTextContent('Guardado. ¿Compartís tu nuevo RM?');
      act(() => vi.advanceTimersByTime(SAVED_NOTICE_MS * 10));
      expect(onExpire).not.toHaveBeenCalled();
      act(() => screen.getByRole('button', { name: 'Compartir' }).click());
      expect(offer.onAccept).toHaveBeenCalledOnce();
      act(() => screen.getByRole('button', { name: 'Ahora no' }).click());
      expect(offer.onDecline).toHaveBeenCalledOnce();
    });

    it('sin texto no ofrece nada', () => {
      render(<SavedNotice text={null} onExpire={() => {}} offer={offer} />);
      expect(screen.getByRole('status')).toBeEmptyDOMElement();
      expect(screen.queryByRole('button')).toBeNull();
    });
  });
});
