import type { RemoveExercise } from '../hooks/useRemoveExercise';
import { ConfirmDialog } from './ConfirmDialog';

/** Texto de la zona de peligro y de la confirmación del profe (CAT-A5). */
export const CATALOG_REMOVE_TEXT =
  'Deja de aparecer para todos los atletas. Quien tenga marcas cargadas va a poder conservarlas.';

const MESSAGES = {
  own: 'Se borra el ejercicio con todo su historial. No se puede deshacer.',
  // CAT-A16: el ejercicio ya no está en el catálogo; lo que se pierde son las marcas.
  orphan: 'Se borran tus marcas de este ejercicio. No se puede deshacer.',
  catalog: CATALOG_REMOVE_TEXT,
};

/** Confirmación de EJE-A18 (igual en el detalle y en editar), de CAT-A16 y de CAT-A5. */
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
      title={kind === 'catalog' ? `¿Eliminar «${name}» para todos?` : `¿Eliminar «${name}»?`}
      message={MESSAGES[kind]}
      confirmLabel="Eliminar"
    />
  );
}
