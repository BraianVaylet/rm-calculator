import {
  type RefObject,
  type SyntheticEvent,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Button } from './Button';
import { IconButton } from './IconButton';
import { Icon } from './Icons';
import { type Placement, placeBubble, type Rect, TOUR_MARGIN } from './tourPlacement';

export type TourStep = {
  /** Valor de `data-tour` de la parte que explica. */
  target: string;
  title: string;
  text: string;
};

type TourProps = {
  /** Se recorren solo los que tienen su parte en la página al abrir. */
  steps: readonly TourStep[];
  /** El ícono que lo abrió: la cruz va en su lugar. */
  toggleRef: RefObject<HTMLElement | null>;
  onClose: () => void;
};

type Layout = { hole: Rect | null; toggle: Rect | null; bubble: Placement };

/** Aire entre la parte señalada y el borde del recorte. */
const HOLE_PADDING = 4;

const find = (target: string) => document.querySelector(`[data-tour="${target}"]`);

function rectOf(element: Element | null): Rect | null {
  if (!element) return null;
  const { left, top, width, height } = element.getBoundingClientRect();
  return { left, top, width, height };
}

/**
 * Tutorial de una página (COM-A14 a A17). Se monta para abrirlo. Es un <dialog> a pantalla
 * completa con showModal(), como Modal: la página queda inerte y el foco, Escape y «atrás» los
 * maneja el navegador. El velo es la sombra del recorte que rodea a la parte señalada.
 */
export function Tour({ steps, toggleRef, onClose }: TourProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const [present] = useState(() => steps.filter((step) => find(step.target)));
  const [index, setIndex] = useState(0);
  const [layout, setLayout] = useState<Layout | null>(null);
  const id = useId();
  const titleId = `${id}-title`;
  const textId = `${id}-text`;
  const step = present[index];
  const last = index === present.length - 1;
  const target = step?.target ?? '';

  // Abrir y cerrar en efectos de layout: el cierre corre con el <dialog> todavía en la página,
  // y el navegador le devuelve el foco al ícono.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    const { scrollX, scrollY } = window;
    dialog?.showModal();
    nextRef.current?.focus();
    return () => {
      dialog?.close();
      window.scrollTo(scrollX, scrollY);
    };
  }, []);

  const measure = useCallback(() => {
    const bubble = bubbleRef.current;
    if (!bubble) return;
    const hole = rectOf(find(target));
    setLayout({
      hole,
      toggle: rectOf(toggleRef.current),
      bubble: placeBubble(
        hole,
        { width: bubble.offsetWidth, height: bubble.offsetHeight },
        { width: window.innerWidth, height: window.innerHeight },
      ),
    });
  }, [target, toggleRef]);

  // Medir antes de pintar: el globo nunca se ve en el lugar del anterior.
  useLayoutEffect(() => {
    bringIntoView(find(target), bubbleRef.current?.offsetHeight ?? 0);
    measure();
    window.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      window.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [target, measure]);

  if (!step) return null;

  function next() {
    if (last) onClose();
    else setIndex(index + 1);
  }

  function handleCancel(event: SyntheticEvent<HTMLDialogElement>) {
    event.preventDefault();
    onClose();
  }

  function handleNativeClose() {
    // Un cierre que el navegador no dejó frenar (Escape repetido). El de desmontarse no cuenta.
    if (!dialogRef.current?.open) onClose();
  }

  const { hole, toggle, bubble } = layout ?? {};

  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: tocar en cualquier lado es un atajo; con teclado está «Siguiente», cuyo clic llega acá.
    <dialog
      ref={dialogRef}
      className="bv-tour"
      aria-labelledby={titleId}
      aria-describedby={textId}
      onClick={next}
      onCancel={handleCancel}
      onClose={handleNativeClose}
    >
      <div
        className="bv-tour__hole"
        aria-hidden="true"
        style={
          hole
            ? {
                left: hole.left - HOLE_PADDING,
                top: hole.top - HOLE_PADDING,
                width: hole.width + HOLE_PADDING * 2,
                height: hole.height + HOLE_PADDING * 2,
              }
            : undefined
        }
      />
      <div
        ref={bubbleRef}
        className="bv-tour__bubble"
        data-side={bubble?.side}
        style={{ left: bubble?.left ?? TOUR_MARGIN, top: bubble?.top ?? TOUR_MARGIN }}
      >
        <span className="bv-tour__arrow" aria-hidden="true" style={{ left: bubble?.arrow }} />
        {/* El foco se queda en el botón: lo que cambia se anuncia. */}
        <div className="bv-tour__body" aria-live="polite">
          <h1 className="bv-tour__title" id={titleId}>
            {step.title}
          </h1>
          <p className="bv-tour__text" id={textId}>
            {step.text}
          </p>
        </div>
        <div className="bv-tour__foot">
          <p className="caption bv-tour__count">
            {index + 1} de {present.length}
          </p>
          {/* Sin `onClick`: el toque sube al <dialog>, como cualquier otro. */}
          <Button ref={nextRef} variant="primary">
            {last ? 'Listo' : 'Siguiente'}
          </Button>
        </div>
      </div>
      <IconButton
        label="Cerrar tutorial"
        className="bv-tour__close"
        style={toggle ? { left: toggle.left, top: toggle.top } : undefined}
        onClick={(event) => {
          event.stopPropagation();
          onClose();
        }}
      >
        <Icon name="close" />
      </IconButton>
    </dialog>
  );
}

/**
 * Deja la parte debajo del encabezado, con lugar para el globo (COM-A17). Lo que ya se ve entero
 * no se mueve, y lo que está en una barra fija tampoco.
 */
function bringIntoView(element: Element | null, bubbleHeight: number) {
  if (!element || element.closest('.bv-header, .bv-cta-bar--fixed')) return;
  const { top, bottom } = element.getBoundingClientRect();
  const header = document.querySelector('.bv-header')?.getBoundingClientRect().bottom ?? 0;
  const room = bubbleHeight + TOUR_MARGIN * 3;
  if (top >= header && bottom + room <= window.innerHeight) return;
  window.scrollTo(window.scrollX, window.scrollY + top - header - TOUR_MARGIN);
}
