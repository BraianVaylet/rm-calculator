import type { KeyboardEvent } from 'react';

type TextControl = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

/** Tipos de input que no reciben texto: «Siguiente» los salta, como el teclado nativo. */
const NOT_TEXT = new Set([
  'hidden',
  'checkbox',
  'radio',
  'button',
  'submit',
  'reset',
  'file',
  'range',
  'color',
  'image',
]);

function isTextEntry(element: Element): element is TextControl {
  if (element instanceof HTMLInputElement) return !element.disabled && !NOT_TEXT.has(element.type);
  return (
    (element instanceof HTMLTextAreaElement || element instanceof HTMLSelectElement) &&
    !element.disabled
  );
}

/**
 * `onKeyDown` de un formulario: Enter en un input con `enterKeyHint="next"`
 * enfoca el próximo campo de texto habilitado en vez de enviar (003 plan FE-3,
 * decisión 9). La tecla «Siguiente» del teclado de Android manda Enter, y sin
 * esto el navegador envía el formulario a medio llenar. El último campo lleva
 * `go`/`send`/`done` y envía como siempre.
 */
export function advanceOnEnter(event: KeyboardEvent<HTMLFormElement>) {
  const { target } = event;
  if (event.key !== 'Enter' || event.nativeEvent.isComposing) return;
  if (!(target instanceof HTMLInputElement) || target.getAttribute('enterkeyhint') !== 'next') {
    return;
  }
  const fields = [...event.currentTarget.elements].filter(isTextEntry);
  const next = fields[fields.indexOf(target) + 1];
  if (!next) return;
  event.preventDefault();
  next.focus();
}
