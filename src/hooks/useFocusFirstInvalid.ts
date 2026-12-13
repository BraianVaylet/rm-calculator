import { type RefObject, useEffect, useRef } from 'react';

/**
 * Lleva el foco al primer campo con error cada vez que cambian los errores de
 * campo: el lector de pantalla lee el label y el mensaje, y con una mano no hay
 * que buscar dónde corregir.
 */
export function useFocusFirstInvalid(
  fields: Record<string, string>,
): RefObject<HTMLFormElement | null> {
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (Object.keys(fields).length === 0) return;
    form.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [fields]);
  return form;
}
