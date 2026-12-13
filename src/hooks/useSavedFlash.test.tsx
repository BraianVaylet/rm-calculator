import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SAVED_FLASH_MS, useSavedFlash } from './useSavedFlash';

// specs/design-system.md: «✓ Guardado» durante 2 s tras guardar.
describe('useSavedFlash', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('dura 2 s', () => {
    expect(SAVED_FLASH_MS).toBe(2000);
    const { result } = renderHook(() => useSavedFlash());
    expect(result.current[0]).toBe(false);
    act(() => result.current[1]());
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(1999));
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(1));
    expect(result.current[0]).toBe(false);
  });

  it('guardar otra vez reinicia los 2 s', () => {
    const { result } = renderHook(() => useSavedFlash());
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(1500));
    act(() => result.current[1]());
    act(() => vi.advanceTimersByTime(1500));
    expect(result.current[0]).toBe(true);
    act(() => vi.advanceTimersByTime(500));
    expect(result.current[0]).toBe(false);
  });

  it('al desmontar no queda ningún timer', () => {
    const { result, unmount } = renderHook(() => useSavedFlash());
    act(() => result.current[1]());
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
