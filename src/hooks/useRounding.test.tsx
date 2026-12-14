import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRounding } from './useRounding';

// CAL-A5: redondeo recordado en el dispositivo (`bv-round`), Aproximado por defecto.
describe('useRounding', () => {
  beforeEach(() => localStorage.clear());

  it('sin preferencia guardada arranca en Aproximado', () => {
    const { result } = renderHook(() => useRounding());
    expect(result.current[0]).toBe('approx');
  });

  it.each(['x', '2.5'])('una preferencia inválida o de la v1 (%s) cae en Aproximado', (saved) => {
    localStorage.setItem('bv-round', saved);
    const { result } = renderHook(() => useRounding());
    expect(result.current[0]).toBe('approx');
  });

  it('el cambio se guarda y se recupera en un montaje nuevo', () => {
    const first = renderHook(() => useRounding());
    act(() => first.result.current[1]('exact'));
    expect(first.result.current[0]).toBe('exact');
    expect(localStorage.getItem('bv-round')).toBe('exact');
    first.unmount();
    const second = renderHook(() => useRounding());
    expect(second.result.current[0]).toBe('exact');
  });
});
