import { type RefObject, useEffect, useId, useRef, useState } from 'react';
import { useRepositories } from '../data/RepositoriesContext';
import { canRemoveEntry, entryValue } from '../domain/entries';
import type { AppError } from '../domain/errors';
import { formatDate, formatNumber } from '../domain/format';
import type { RmEntry } from '../domain/models';
import type { EntryInputData } from '../domain/schemas';
import { type RmWithSeries, seriesCountText } from '../domain/series';
import { useAction } from './useAction';

/** «72,5 kg», «12 reps» o «— reps», según el modo actual (EJE-A16). */
export function entryText(entry: RmEntry, gimnastico: boolean): string {
  const value = entryValue(entry, gimnastico);
  // Espacio duro: la cifra y la unidad no se separan al cortar la línea.
  return `${value == null ? '—' : formatNumber(value)}\u00a0${gimnastico ? 'reps' : 'kg'}`;
}

/** « y sus 3 series»: se van con su RM (SER-A10), también si el modo no las muestra. */
function withItsSeries({ series }: RmWithSeries): string {
  if (series.length === 0) return '';
  return series.length === 1 ? ' y su serie' : ` y sus ${seriesCountText(series.length)}`;
}

type Options = {
  uid: string;
  id: string;
  gimnastico: boolean;
  entries: RmWithSeries[];
  /** REG-A14: el único registro no se borra. `false` en los del catálogo (CAT-A10). */
  protectLast: boolean;
  /** Dónde dejar el foco tras borrar si el encabezado del historial ya no está. */
  fallbackFocus?: RefObject<HTMLElement | null>;
};

export type EntryEditor = {
  /** Prefijo de ids de la sección. */
  prefix: string;
  headingRef: RefObject<HTMLHeadingElement | null>;
  /** Id del registro con el formulario abierto, `'new'` o `null`. Uno a la vez. */
  editing: string | null;
  open: (target: string) => void;
  /** Cierra el formulario y deja el foco en el elemento con ese id. */
  close: (returnTo: string) => void;
  update: (entry: RmEntry, input: EntryInputData) => Promise<void>;
  askDelete: (entry: RmWithSeries) => void;
  /** Un solo registro y protegido: el tacho avisa en vez de borrar. */
  onlyOne: boolean;
  lastWarning: boolean;
  removeError: AppError | null;
  editId: (entryId: string) => string;
  dialog: {
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    loading: boolean;
    onConfirm: () => void;
    onCancel: () => void;
  };
};

/** Editar y borrar registros en el lugar (REG-A11..A14, CAT-A9, A10). */
export function useEntryEditor({
  uid,
  id,
  gimnastico,
  entries,
  protectLast,
  fallbackFocus,
}: Options): EntryEditor {
  const { exercises } = useRepositories();
  const prefix = useId();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [editing, setEditing] = useState<string | null>(null);
  // El registro queda guardado al cerrar: el texto no se vacía durante el cierre.
  const [toDelete, setToDelete] = useState<RmWithSeries | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [lastWarning, setLastWarning] = useState(false);
  const remove = useAction<'remove'>();
  // Dónde dejar el foco cuando se cierra un formulario o el diálogo.
  const focusNext = useRef<string | null>(null);
  const onlyOne = protectLast && !canRemoveEntry(entries.length);

  // Corre después del efecto del diálogo (hijo), así el foco no lo pisa el cierre.
  useEffect(() => {
    if (editing !== null || confirming || !focusNext.current) return;
    const target = focusNext.current;
    focusNext.current = null;
    if (target === 'heading') (headingRef.current ?? fallbackFocus?.current)?.focus();
    else document.getElementById(target)?.focus();
  }, [editing, confirming, fallbackFocus]);

  const editId = (entryId: string) => `${prefix}-edit-${entryId}`;

  function close(returnTo: string) {
    focusNext.current = returnTo;
    setEditing(null);
  }

  function askDelete(entry: RmWithSeries) {
    // REG-A14: con un solo registro, el tacho avisa y no hace nada más.
    if (onlyOne) {
      setLastWarning(true);
      return;
    }
    setToDelete(entry);
    setConfirming(true);
  }

  function confirmDelete() {
    const entry = toDelete;
    if (!entry) return;
    void remove.run('remove', async () => {
      try {
        await exercises(uid).removeEntry(id, entry.id);
      } finally {
        focusNext.current = 'heading';
        setConfirming(false);
      }
    });
  }

  return {
    prefix,
    headingRef,
    editing,
    open: (target) => {
      setLastWarning(false);
      setEditing(target);
    },
    close,
    update: async (entry, input) => {
      await exercises(uid).updateEntry(id, entry.id, input);
      close(editId(entry.id));
    },
    askDelete,
    onlyOne,
    lastWarning,
    removeError: remove.error,
    editId,
    dialog: {
      open: confirming,
      title: '¿Borrar este registro?',
      message: toDelete
        ? `Se borra el registro de ${entryText(toDelete, gimnastico)} del ${formatDate(toDelete.date)}${withItsSeries(toDelete)}.`
        : '',
      confirmLabel: 'Borrar',
      loading: remove.busy === 'remove',
      onConfirm: confirmDelete,
      onCancel: () => setConfirming(false),
    },
  };
}
