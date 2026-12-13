import { useCallback, useEffect, useRef, useState } from 'react';

export const SAVED_FLASH_MS = 2000;

/** «✓ Guardado» durante 2 s tras guardar (specs/design-system.md, EJE-A13, A14). */
export function useSavedFlash(): [boolean, () => void] {
  const [saved, setSaved] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const flash = useCallback(() => {
    clearTimeout(timer.current);
    setSaved(true);
    timer.current = setTimeout(() => setSaved(false), SAVED_FLASH_MS);
  }, []);

  return [saved, flash];
}
