import { ButtonLink } from './ButtonLink';
import { EmptyState } from './EmptyState';

/** EJE-A20: ejercicio inexistente o eliminado, en el detalle o en editar. */
export function ExerciseNotFound() {
  return (
    <EmptyState
      icon="barbell"
      title="No encontramos ese ejercicio"
      text="Puede que lo hayas eliminado."
      action={<ButtonLink to="/">Ir a mis ejercicios</ButtonLink>}
    />
  );
}
