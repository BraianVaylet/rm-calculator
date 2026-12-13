import type { EntryFormValues } from '../domain/entries';
import { LIMITS } from '../domain/limits';
import { Field } from './Field';

/** Errores por campo del registro, con las claves del repositorio (sin prefijo). */
export type EntryErrors = Partial<Record<'rmKg' | 'reps' | 'date' | 'comment', string>>;

const ENTRY_KEYS = ['rmKg', 'reps', 'date', 'comment'] as const;

/**
 * Errores de campo de `useAction` → los del registro. El alta los manda con
 * prefijo `entry.` (DATA-6); `addEntry`/`updateEntry`, sin prefijo.
 */
export function entryErrorsFrom(fields: Record<string, string>, prefix = ''): EntryErrors {
  const errors: EntryErrors = {};
  for (const key of ENTRY_KEYS) {
    const message = fields[`${prefix}${key}`];
    if (message) errors[key] = message;
  }
  return errors;
}

type EntryFieldsProps = {
  gimnastico: boolean;
  values: EntryFormValues;
  errors: EntryErrors;
  onChange: (patch: Partial<EntryFormValues>) => void;
  /** Tecla de Enter del comentario: `go` si es el último campo y Enter guarda. */
  lastHint?: 'next' | 'go';
};

/**
 * Campos de un registro (spec 004 REG-A1..A3): RM en kg **o** máximo de reps
 * según el modo, fecha y comentario. Cambiar de modo no borra lo tipeado en el
 * otro campo: se descarta al guardar (REG-A5).
 */
export function EntryFields({
  gimnastico,
  values,
  errors,
  onChange,
  lastHint = 'next',
}: EntryFieldsProps) {
  return (
    <>
      {gimnastico ? (
        <Field label="Máximo de repeticiones (opcional)" error={errors.reps}>
          {(control) => (
            <input
              {...control}
              name="reps"
              inputMode="numeric"
              autoComplete="off"
              enterKeyHint="next"
              placeholder="Ej: 12"
              value={values.reps}
              onChange={(event) => onChange({ reps: event.target.value })}
            />
          )}
        </Field>
      ) : (
        <Field label="RM (kg)" error={errors.rmKg}>
          {(control) => (
            <input
              {...control}
              name="rm"
              inputMode="decimal"
              autoComplete="off"
              enterKeyHint="next"
              placeholder="Ej: 100"
              value={values.rm}
              onChange={(event) => onChange({ rm: event.target.value })}
            />
          )}
        </Field>
      )}
      <Field label="Fecha" error={errors.date}>
        {(control) => (
          <input
            {...control}
            type="date"
            name="date"
            required
            value={values.date}
            onChange={(event) => onChange({ date: event.target.value })}
          />
        )}
      </Field>
      <Field label="Comentario (opcional)" error={errors.comment}>
        {(control) => (
          <input
            {...control}
            name="comment"
            autoComplete="off"
            enterKeyHint={lastHint}
            maxLength={LIMITS.comment.max}
            placeholder="Ej: con cinturón, sin dolor de hombro…"
            value={values.comment}
            onChange={(event) => onChange({ comment: event.target.value })}
          />
        )}
      </Field>
    </>
  );
}
