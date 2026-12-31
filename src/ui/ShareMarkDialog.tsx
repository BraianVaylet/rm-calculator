import { useEffect, useRef, useState } from 'react';
import { BOX } from '../domain/brand';
import { markPostText, markText, type SharedMark } from '../domain/share';
import { useSavedFlash } from '../hooks/useSavedFlash';
import { loadBoxLogo, renderMark } from '../lib/markImage';
import { canShareImages, copyText, downloadFile, shareFile } from '../lib/share';
import { Alert } from './Alert';
import { Button } from './Button';
import { Icon } from './Icons';
import { Modal } from './Modal';

type ShareMarkDialogProps = {
  /** La marca a compartir, fija mientras está abierto; `null` cerrado. */
  mark: SharedMark | null;
  onClose: () => void;
};

/**
 * Compartir una marca (spec 019). Una web no puede abrir la historia de Instagram ya armada, y
 * Instagram y Facebook descartan el texto que acompaña a la imagen: se pasa la imagen por el
 * menú del celular y el texto por el portapapeles.
 */
export function ShareMarkDialog({ mark, onClose }: ShareMarkDialogProps) {
  // Cerrado también: al compartir puede no haber señal. Si falla, `renderMark` lo pide de nuevo.
  useEffect(() => {
    loadBoxLogo().catch(() => {});
  }, []);

  return (
    <Modal
      open={mark !== null}
      title={mark?.gimnastico ? 'Compartir mi marca' : 'Compartir mi RM'}
      onClose={onClose}
    >
      {mark && <ShareMark mark={mark} />}
    </Modal>
  );
}

const ERRORS = {
  image: 'No pudimos armar la imagen. Probá de nuevo.',
  menu: 'No pudimos abrir el menú de compartir. Descargá la imagen y subila vos.',
  copy: 'No pudimos copiar el texto. Mantenelo apretado para seleccionarlo.',
} as const;

function ShareMark({ mark }: { mark: SharedMark }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<keyof typeof ERRORS | null>(null);
  const [withMenu, setWithMenu] = useState(canShareImages);
  const [copied, flashCopied] = useSavedFlash();
  const text = markPostText(mark);

  // Se arma al abrir y no al tocar «Compartir»: el menú del sistema solo se abre dentro del
  // toque, y esperar la imagen lo pierde.
  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` es el reintento.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let alive = true;
    renderMark(canvas, mark).then(
      (image) => alive && setFile(image),
      () => alive && setError('image'),
    );
    return () => {
      alive = false;
    };
  }, [mark, attempt]);

  async function copy() {
    if (await copyText(text)) {
      flashCopied();
      setError((prev) => (prev === 'copy' ? null : prev));
    } else setError('copy');
  }

  async function share(image: File) {
    // Sin esperar: el menú tiene que abrirse en este mismo toque.
    void copy();
    if (await shareFile(image)) return;
    setWithMenu(false);
    setError('menu');
  }

  function retry() {
    setError(null);
    setAttempt((prev) => prev + 1);
  }

  const failed = error === 'image';

  return (
    <div className="bv-stack bv-stack--form">
      <p className="bv-modal__text">
        {withMenu
          ? 'Elegí Instagram o Facebook en el menú que se abre. El texto se copia solo: pegalo en tu publicación.'
          : 'Descargá la imagen y subila a Instagram o Facebook con este texto.'}
      </p>
      {error && <Alert announce>{ERRORS[error]}</Alert>}
      <div className="bv-share-mark">
        <canvas
          ref={canvasRef}
          className="bv-share-mark__image"
          data-theme="dark"
          width={1080}
          height={1920}
          role="img"
          aria-label={`${markTitle(mark)}: ${mark.name}, ${markText(mark.value, mark.gimnastico)}`}
        />
        <p className="bv-share-mark__text">{text}</p>
      </div>
      <p className="caption bv-share-mark__tip">
        Para etiquetar al box en una historia, escribí {BOX.instagram.handle} y elegí la cuenta.
      </p>
      <div className="bv-modal__actions">
        <Button full onClick={() => void copy()}>
          {copied ? (
            <span className="bv-save-label">
              <Icon name="check" />
              Copiado
            </span>
          ) : (
            'Copiar texto'
          )}
        </Button>
        {/* Un solo botón que cambia: al reintentar no se pierde el foco. */}
        <Button
          variant="primary"
          full
          data-autofocus
          loading={!failed && file === null}
          onClick={() => {
            if (failed) retry();
            else if (file) withMenu ? void share(file) : downloadFile(file);
          }}
        >
          {failed ? 'Reintentar' : withMenu ? 'Compartir' : 'Descargar'}
        </Button>
      </div>
      <span role="status" className="bv-sr-only">
        {copied ? 'Texto copiado' : ''}
      </span>
    </div>
  );
}

function markTitle({ gimnastico, fresh }: SharedMark) {
  if (gimnastico) return fresh ? 'Nueva marca' : 'Mi marca';
  return fresh ? 'Nuevo RM' : 'Mi RM';
}
