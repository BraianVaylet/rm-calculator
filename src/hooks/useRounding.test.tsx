import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { useRounding } from './useRounding';

// CAL-A5: redondeo recordado en el dispositivo (`bv-round`), 2,5 por defecto.
describe('useRounding', () => {
  beforeEach(() => localStorage.clear());

  it('sin preferencia guardada arranca en 2,5', () => {
    const { result } = renderHook(() => useRounding());
    expect(result.current[0]).toBe('2.5');
  });

  it('una preferencia inválida cae en 2,5', () => {
    localStorage.setItem('bv-round', 'x');
    const { result } = renderHook(() => useRounding());
    expect(result.current[0]).toBe('2.5');
  });

  it('el cambio se guarda y se recupera en un montaje nuevo', () => {
    const first = renderHook(() => useRounding());
    act(() => first.result.current[1]('1.25'));
    expect(first.result.current[0]).toBe('1.25');
    expect(localStorage.getItem('bv-round')).toBe('1.25');
    first.unmount();
    const second = renderHook(() => useRounding());
    expect(second.result.current[0]).toBe('1.25');
  });
});
