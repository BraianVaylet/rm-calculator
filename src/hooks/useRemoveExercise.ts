import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useRepositories } from '../data/RepositoriesContext';
import type { AppError } from '../domain/errors';
import { useAction } from './useAction';

export type RemoveExercise = {
  /** Abre la confirmación. */
  ask: () => void;
  /** Ya borrado y saliendo: el snapshot `null` que llega antes de navegar no es «no encontrado». */
  leaving: boolean;
  error: AppError | null;
  dialog: { open: boolean; loading: boolean; onConfirm: () => void; onCancel: () => void };
};

/**
 * Eliminar el ejercicio desde el detalle o desde editar (EJE-A18). Con `catalog`,
 * el profe lo borra del catálogo para todos (CAT-A5).
 */
export function useRemoveExercise(uid: string, id: string, catalogItem = false): RemoveExercise {
  const { exercises, catalog } = useRepositories();
  const navigate = useNavigate();
  const action = useAction<'remove'>();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);

  function confirm() {
    void action.run('remove', async () => {
      setLeaving(true);
      try {
        // Vuelve a la Home sin esperar al servidor (spec 006).
        await (catalogItem ? catalog.remove(id) : exercises(uid).remove(id));
      } catch (thrown) {
        setLeaving(false);
        setOpen(false);
        throw thrown;
      }
      navigate('/', { replace: true });
    });
  }

  return {
    ask: () => setOpen(true),
    leaving,
    error: action.error,
    dialog: {
      open,
      loading: action.busy === 'remove',
      onConfirm: confirm,
      onCancel: () => setOpen(false),
    },
  };
}
