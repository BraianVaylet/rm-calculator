import { type FormEvent, useEffect, useId, useMemo, useState } from 'react';
import type { EntryInputData } from '../data/ports';
import { type EntryFormValues, entryFormToInput } from '../domain/entries';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { Alert } from './Alert';
import { advanceOnEnter } from './advanceOnEnter';
import { Button } from './Button';
import { EntryFields, entryErrorsFrom } from './EntryFields';

type EntryFormProps = {
  title: string;
  /** `h3` dentro de una sección con su propio `h2` (editar). */
  titleLevel?: 2 | 3;
  gimnastico: boolean;
  /** Valores al abrir. El formulario se monta al abrir y se desmonta al cerrar. */
  initial: EntryFormValues;
  /** La operación del repositorio. Un `VALIDATION` vuelve como errores por campo. */
  save: (input: EntryInputData) => Promise<void>;
  onCancel: () => void;
};

/** Un registro en una card con Cancelar / Guardar (REG-A10, A12, A15). */
export function EntryForm({
  title,
  titleLevel = 2,
  gimnastico,
  initial,
  save,
  onCancel,
}: EntryFormProps) {
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const titleId = useId();
  const [values, setValues] = useState(initial);
  const errors = useMemo(() => entryErrorsFrom(action.fields), [action.fields]);
  const Heading = titleLevel === 3 ? 'h3' : 'h2';

  // Se abre para escribir: el foco va al primer campo.
  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>('input')?.focus();
  }, [formRef]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Doble toque: `useAction` es single-flight y el botón en carga no envía.
    // Al terminar, `busy` vuelve a null en el mismo render que cierra el
    // formulario: no queda ventana para un segundo guardado.
    void action.run('save', () => save(entryFormToInput(gimnastico, values)));
  }

  return (
    <section className="bv-card" aria-labelledby={titleId}>
      <Heading className="bv-card__title" id={titleId}>
        {title}
      </Heading>
      {action.error && <Alert announce>{action.error.message}</Alert>}
      <form
        ref={formRef}
        className="bv-stack bv-stack--form"
        noValidate
        onSubmit={handleSubmit}
        onKeyDown={advanceOnEnter}
      >
        <EntryFields
          gimnastico={gimnastico}
          values={values}
          errors={errors}
          lastHint="go"
          onChange={(patch) => setValues((prev) => ({ ...prev, ...patch }))}
        />
        <div className="bv-form-actions">
          <Button full onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" full loading={action.busy === 'save'}>
            Guardar
          </Button>
        </div>
      </form>
    </section>
  );
}

/** Registro nuevo: vacío, con la fecha de hoy. */
export function emptyEntryValues(today: string): EntryFormValues {
  return { rm: '', reps: '', date: today, comment: '' };
}
