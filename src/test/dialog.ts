// jsdom no implementa showModal/close de <dialog>. Shim mínimo para los tests de
// componentes: el foco atrapado, el Esc nativo y el top layer se verifican en un
// navegador real.
const proto = HTMLDialogElement.prototype;

if (typeof proto.showModal !== 'function') {
  proto.showModal = function showModal(this: HTMLDialogElement) {
    this.open = true;
  };
  proto.close = function close(this: HTMLDialogElement) {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event('close'));
  };
}

/** Simula el Esc nativo: `cancel` cancelable y, si nadie lo frena, `close`. */
export function pressEscape(dialog: HTMLDialogElement) {
  const cancel = new Event('cancel', { cancelable: true });
  if (dialog.dispatchEvent(cancel)) dialog.close();
}
