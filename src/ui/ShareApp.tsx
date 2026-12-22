import { useEffect, useId, useRef, useState } from 'react';
import { BRAND } from '../domain/brand';
import { usePublishedAccess } from '../hooks/usePublishedAccess';
import { Alert } from './Alert';
import { APP_QR } from './appQr';
import { Button, buttonClass } from './Button';
import { Modal } from './Modal';

const MESSAGE = `Sumate a ${BRAND.name}, la app del box para registrar tus RMs y saber cuánto cargar: ${BRAND.url}`;

/** El código va aparte de la dirección: en el link o en el QR quedaría en el historial (ACC-A14). */
function whatsappUrl(code: string | undefined) {
  const text = code ? `${MESSAGE}\nCódigo de acceso: ${code}` : MESSAGE;
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

// Spec 015 (USO-A20..A22): sumar a alguien sin dictarle la dirección, que sale de `BRAND.url`
// y del QR generado. Lo único que se lee es el código de acceso, al abrir. Lo muestra Account
// solo al admin.
export function ShareApp() {
  const [open, setOpen] = useState(false);
  const hintId = useId();

  return (
    <>
      <Button full onClick={() => setOpen(true)}>
        Compartir la app
      </Button>
      <Modal
        open={open}
        title="Compartir la app"
        onClose={() => setOpen(false)}
        descriptionId={hintId}
      >
        <p className="bv-modal__text" id={hintId}>
          Que escaneen el código con la cámara del celular.
        </p>
        {/* Siempre oscuro sobre blanco (USO-A21): invertido, muchos lectores no lo toman. */}
        <div className="bv-qr" data-theme="light">
          <svg
            className="bv-qr__code"
            viewBox={APP_QR.viewBox}
            role="img"
            aria-label="Código QR de la app"
            shapeRendering="crispEdges"
          >
            <path d={APP_QR.path} />
          </svg>
        </div>
        <p className="caption bv-qr__address">{new URL(BRAND.url).host}</p>
        <ShareWithCode />
      </Modal>
    </>
  );
}

/** Se monta con el diálogo abierto: cada vez lee el vigente. */
function ShareWithCode() {
  const { access, error, loading, reload } = usePublishedAccess();
  const linkRef = useRef<HTMLAnchorElement>(null);

  // «Reintentar» se va con el foco adentro cuando sale bien: pasa al link que lo reemplaza.
  useEffect(() => {
    if (access !== undefined && document.activeElement === document.body) linkRef.current?.focus();
  }, [access]);

  if (error) {
    return (
      <div className="bv-stack bv-stack--form bv-qr__error">
        <Alert announce>No pudimos leer el código de acceso. Probá de nuevo con conexión.</Alert>
        <Button full loading={loading} onClick={reload}>
          Reintentar
        </Button>
      </div>
    );
  }
  return (
    <>
      {access && (
        <p className="bv-qr__access">
          Código de acceso <span className="bv-qr__access-code">{access.code}</span>
        </p>
      )}
      <div className="bv-modal__actions">
        {access === undefined ? (
          <Button variant="primary" full loading>
            Enviar por WhatsApp
          </Button>
        ) : (
          <a
            ref={linkRef}
            className={buttonClass(true)}
            data-variant="primary"
            href={whatsappUrl(access?.code)}
            target="_blank"
            rel="noopener noreferrer"
          >
            Enviar por WhatsApp
          </a>
        )}
      </div>
    </>
  );
}
