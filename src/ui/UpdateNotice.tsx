import { useLayoutEffect, useRef } from 'react';
import { Button } from './Button';

/**
 * - `hidden`: no hay versión nueva, o el usuario dijo «Ahora no».
 * - `offer`: hay versión nueva; «Ahora no» y «Actualizar».
 * - `installing`: la barra se llena.
 * - `ready`: 100 %, ya se pidió la recarga.
 * - `failed`: pasó la espera y la recarga no llegó.
 * - `updated`: volvió de la recarga con otra versión.
 */
export type UpdatePhase = 'hidden' | 'offer' | 'installing' | 'ready' | 'failed' | 'updated';

export type UpdateNoticeProps = {
  phase: UpdatePhase;
  /** 0..100. Solo en `installing` y `ready`. */
  progress: number;
  onUpdate: () => void;
  onDismiss: () => void;
  onRetry: () => void;
};

/** Alto de la barra en el elemento raíz: el CTA de la Home sube lo mismo (app.css). */
const OFFSET_VAR = '--bv-update-bar';

// APA-A11 (007 tech §5.1). Port de `AvisoDeVersion` de bv-bahia-archers-league.
// Una barra y no un modal: entre series no puede tapar la pantalla ni robar el
// foco. Informa y espera; actualizar es siempre decisión del usuario.
export function UpdateNotice({ phase, progress, onUpdate, onDismiss, onRetry }: UpdateNoticeProps) {
  const ref = useRef<HTMLDivElement>(null);
  const visible = phase !== 'hidden';

  useLayoutEffect(() => {
    const element = ref.current;
    if (!visible || !element) return;
    const root = document.documentElement;
    const publish = () => root.style.setProperty(OFFSET_VAR, `${element.offsetHeight}px`);
    publish();
    // jsdom y navegadores viejos no tienen ResizeObserver: queda el alto inicial.
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(publish);
    observer?.observe(element);
    return () => {
      observer?.disconnect();
      root.style.removeProperty(OFFSET_VAR);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <div ref={ref} role="status" className="bv-update-bar">
      <div className="bv-update-bar__inner">
        {phase === 'offer' && (
          <>
            <p className="bv-update-bar__text">
              Hay una <strong>versión nueva</strong> de la app. Se instala en unos segundos.
            </p>
            {/* «Ahora no» primero y del mismo ancho: la que se toca sin mirar no interrumpe. */}
            <div className="bv-update-bar__actions">
              <Button full onClick={onDismiss}>
                Ahora no
              </Button>
              <Button variant="primary" full onClick={onUpdate}>
                Actualizar
              </Button>
            </div>
          </>
        )}
        {(phase === 'installing' || phase === 'ready') && (
          <Installing progress={progress} ready={phase === 'ready'} />
        )}
        {phase === 'failed' && (
          <>
            <p className="bv-update-bar__text">
              <strong>No se pudo terminar</strong> la actualización. Tus marcas siguen guardadas.
            </p>
            <Button full onClick={onRetry}>
              Reintentar
            </Button>
          </>
        )}
        {phase === 'updated' && (
          <p className="bv-update-bar__text">
            <strong>App actualizada.</strong> Ya tenés la versión nueva.
          </p>
        )}
      </div>
    </div>
  );
}

/**
 * Sin botones: pedida, la actualización no se cancela. El texto cambia una sola
 * vez (Instalando → Listo) y es lo que anuncia la región `status`; el porcentaje
 * va `aria-hidden` porque cambia diez veces por segundo. El valor lo lleva el progressbar.
 */
function Installing({ progress, ready }: { progress: number; ready: boolean }) {
  return (
    <>
      <div className="bv-update-bar__row">
        <p className="bv-update-bar__text">
          {ready ? (
            <>
              <strong>Listo.</strong> Reiniciando…
            </>
          ) : (
            <>
              <strong>Instalando</strong> la versión nueva…
            </>
          )}
        </p>
        <span aria-hidden="true" className="bv-update-bar__percent">
          {progress} %
        </span>
      </div>
      <div
        role="progressbar"
        aria-label="Instalación de la versión nueva"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="bv-update-bar__track"
      >
        {/* scaleX y no width: no recalcula el layout en cada paso. */}
        <div
          data-testid="update-progress-fill"
          className="bv-update-bar__fill"
          style={{ transform: `scaleX(${progress / 100})` }}
        />
      </div>
    </>
  );
}
