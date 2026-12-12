import {
  type PointerEvent,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useId,
  useRef,
} from 'react';
import { IconButton } from './IconButton';
import { Icon } from './Icons';

type ModalProps = {
  open: boolean;
  title: string;
  /** Pedido de cierre: botón Cerrar, Escape o toque en el velo. El padre cambia `open`. */
  onClose: () => void;
  /** En falso (una acción en curso), ignora Escape, velo y Cerrar. */
  dismissible?: boolean;
  /** id del texto que describe el diálogo (el mensaje de un ConfirmDialog). */
  descriptionId?: string;
  children: ReactNode;
};

// <dialog> nativo abierto con showModal(): página inerte, foco atrapado, Escape
// y devolución del foco al disparador los pone el navegador. El <dialog> es una
// capa transparente a pantalla completa (src/styles/app.css) que envuelve el
// .bv-modal del design system: el velo y el layout de hoja salen de bundle.css,
// y el toque en el velo cierra también donde no hay `closedby` (Safari).
export function Modal({
  open,
  title,
  onClose,
  dismissible = true,
  descriptionId,
  children,
}: ModalProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOnVeil = useRef(false);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
      // React no escribe el atributo autofocus, así que showModal enfocaría el
      // primer control (Cerrar). La acción segura se marca con data-autofocus.
      dialog.querySelector<HTMLElement>('[data-autofocus]')?.focus();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  function requestClose() {
    if (dismissible) onClose();
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    // Escape: el estado lo maneja el padre, no el navegador.
    event.preventDefault();
    requestClose();
  }

  function handleNativeClose() {
    // Cierre que no pasó por el padre (p. ej. Escape repetido que el navegador
    // ya no deja frenar): sincronizar el estado.
    if (open) onClose();
  }

  function handlePointerDown(event: PointerEvent<HTMLDivElement>) {
    pressedOnVeil.current = event.target === event.currentTarget;
  }

  function handleVeilClick(event: SyntheticEvent<HTMLDivElement>) {
    // Presionar y soltar en el velo: un arrastre que empieza en el panel no cierra.
    if (event.target === event.currentTarget && pressedOnVeil.current) requestClose();
    pressedOnVeil.current = false;
  }

  return (
    <dialog
      ref={ref}
      className="bv-dialog"
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={handleCancel}
      onClose={handleNativeClose}
    >
      {open && (
        // biome-ignore lint/a11y/noStaticElementInteractions: el velo es un atajo de puntero; Escape y Cerrar cubren el teclado.
        // biome-ignore lint/a11y/useKeyWithClickEvents: ídem.
        <div className="bv-modal" onPointerDown={handlePointerDown} onClick={handleVeilClick}>
          <div className="bv-modal__panel">
            <div className="bv-modal__head">
              <h1 className="bv-modal__title" id={titleId}>
                {title}
              </h1>
              <IconButton
                label="Cerrar"
                onClick={requestClose}
                aria-disabled={dismissible ? undefined : true}
              >
                <Icon name="close" />
              </IconButton>
            </div>
            {children}
          </div>
        </div>
      )}
    </dialog>
  );
}
