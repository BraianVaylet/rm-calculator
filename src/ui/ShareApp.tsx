import { useId, useState } from 'react';
import { BRAND } from '../domain/brand';
import { APP_QR } from './appQr';
import { Button, buttonClass } from './Button';
import { Modal } from './Modal';

const MESSAGE = `Sumate a ${BRAND.name}, la app del box para registrar tus RMs y saber cuánto cargar: ${BRAND.url}`;
const WHATSAPP_URL = `https://wa.me/?text=${encodeURIComponent(MESSAGE)}`;

// Spec 015 (USO-A20..A22): sumar a alguien sin dictarle la dirección. Todo sale de
// `BRAND.url` y del QR generado: no usa red ni Firestore. Lo muestra Account solo al admin.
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
        <div className="bv-modal__actions">
          <a
            className={buttonClass(true)}
            data-variant="primary"
            data-autofocus
            href={WHATSAPP_URL}
            target="_blank"
            rel="noopener noreferrer"
          >
            Enviar por WhatsApp
          </a>
        </div>
      </Modal>
    </>
  );
}
