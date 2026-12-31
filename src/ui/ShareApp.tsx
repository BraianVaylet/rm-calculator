import { useEffect, useId, useRef, useState } from 'react';
import { BOX, BRAND } from '../domain/brand';
import { ASK_FOR_CODE, athleteInvitationText, invitationText } from '../domain/share';
import { usePublishedAccess } from '../hooks/usePublishedAccess';
import { ActionRow } from './ActionRow';
import { Alert } from './Alert';
import { APP_QR } from './appQr';
import { Button } from './Button';
import { Modal } from './Modal';
import { WhatsAppLink } from './WhatsAppLink';

type Step = 'notice' | 'qr' | null;

// Sumar a alguien sin dictarle la dirección, que sale de `BRAND.url` y del QR generado. El
// admin manda también el código de acceso, que se lee al abrir (spec 015, USO-A20..A22). El
// atleta no lo puede leer: comparte sin él, después de un aviso (spec 019, COM-A2 y A3).
export function ShareApp({ audience }: { audience: 'admin' | 'athlete' }) {
  const [step, setStep] = useState<Step>(null);
  const id = useId();
  const hintId = `${id}-hint`;
  const noticeId = `${id}-notice`;
  const isAdmin = audience === 'admin';
  const close = () => setStep(null);

  return (
    <>
      <ActionRow
        icon="share"
        title="Compartir la app"
        hint={isAdmin ? 'QR y link para sumar atletas.' : 'QR y link para tu gente del box.'}
        onClick={() => setStep(isAdmin ? 'qr' : 'notice')}
      />
      {/* Dos diálogos y no uno que cambia: el lector de pantalla anuncia el segundo. */}
      <Modal
        open={step === 'notice'}
        title={`Solo para la gente de ${BOX.name}`}
        onClose={close}
        descriptionId={noticeId}
      >
        <p className="bv-modal__text" id={noticeId}>
          Esta app es exclusiva para quienes entrenan en el box. Compartila solo con tus compañeros
          de {BOX.name}.
        </p>
        <div className="bv-modal__actions">
          <Button full data-autofocus onClick={close}>
            Cancelar
          </Button>
          <Button variant="primary" full onClick={() => setStep('qr')}>
            Aceptar
          </Button>
        </div>
      </Modal>
      <Modal open={step === 'qr'} title="Compartir la app" onClose={close} descriptionId={hintId}>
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
        {isAdmin ? <ShareWithCode /> : <ShareWithoutCode />}
      </Modal>
    </>
  );
}

function ShareWithoutCode() {
  return (
    <>
      <p className="bv-qr__access">{ASK_FOR_CODE}</p>
      <div className="bv-modal__actions">
        <WhatsAppLink text={athleteInvitationText()} />
      </div>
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
          <WhatsAppLink ref={linkRef} text={invitationText(access)} />
        )}
      </div>
    </>
  );
}
