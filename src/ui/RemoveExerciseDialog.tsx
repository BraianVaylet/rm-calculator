import type { RemoveExercise } from '../hooks/useRemoveExercise';
import { ConfirmDialog } from './ConfirmDialog';

const MESSAGES = {
  own: 'Se borra el ejercicio con todo su historial. No se puede deshacer.',
  // CAT-A16: el ejercicio ya no está en el catálogo; lo que se pierde son las marcas.
  orphan: 'Se borran tus marcas de este ejercicio. No se puede deshacer.',
};

/** Confirmación de EJE-A18 (igual en el detalle y en editar) y de CAT-A16. */
export function RemoveExerciseDialog({
  name,
  dialog,
  kind = 'own',
}: {
  name: string;
  dialog: RemoveExercise['dialog'];
  kind?: keyof typeof MESSAGES;
}) {
  return (
    <ConfirmDialog
      {...dialog}
      title={`¿Eliminar «${name}»?`}
      message={MESSAGES[kind]}
      confirmLabel="Eliminar"
    />
  );
}
