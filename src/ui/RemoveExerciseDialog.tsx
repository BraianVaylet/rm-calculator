import type { RemoveExercise } from '../hooks/useRemoveExercise';
import { ConfirmDialog } from './ConfirmDialog';

/** Confirmación de EJE-A18, igual en el detalle y en editar. */
export function RemoveExerciseDialog({
  name,
  dialog,
}: {
  name: string;
  dialog: RemoveExercise['dialog'];
}) {
  return (
    <ConfirmDialog
      {...dialog}
      title={`¿Eliminar «${name}»?`}
      message="Se borra el ejercicio con todo su historial. No se puede deshacer."
      confirmLabel="Eliminar"
    />
  );
}
