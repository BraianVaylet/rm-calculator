import { useId } from 'react';
import { Button } from './Button';
import { Modal } from './Modal';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  /** Qué se pierde y que no se puede deshacer. */
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  /** Acción en curso: la confirmación no se repite y el diálogo no se descarta. */
  loading?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

// Todo borrado pasa por acá. La acción real es danger, nunca el primario.
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel,
  cancelLabel = 'Cancelar',
  loading = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const messageId = useId();
  return (
    <Modal
      open={open}
      title={title}
      onClose={onCancel}
      dismissible={!loading}
      descriptionId={messageId}
    >
      <p className="bv-modal__text" id={messageId}>
        {message}
      </p>
      <div className="bv-modal__actions">
        <Button
          full
          data-autofocus
          aria-disabled={loading ? true : undefined}
          onClick={loading ? undefined : onCancel}
        >
          {cancelLabel}
        </Button>
        <Button variant="danger" full loading={loading} onClick={onConfirm}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}
