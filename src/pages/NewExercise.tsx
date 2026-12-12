import { type FormEvent, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { type SessionUser, useSession } from '../app/session';
import { useRepositories } from '../data/RepositoriesContext';
import { exerciseFormToInput, type NewExerciseForm } from '../domain/commands';
import type { EntryFormValues } from '../domain/entries';
import { todayLocal } from '../domain/format';
import { LIMITS } from '../domain/limits';
import { useAction } from '../hooks/useAction';
import { useFocusFirstInvalid } from '../hooks/useFocusFirstInvalid';
import { Alert } from '../ui/Alert';
import { advanceOnEnter } from '../ui/advanceOnEnter';
import { BackLink } from '../ui/BackLink';
import { Button } from '../ui/Button';
import { type EntryErrors, EntryFields } from '../ui/EntryFields';
import { Check, Field } from '../ui/Field';

/** `/exercises/new` — alta con su primera marca (EJE-A9..A11). */
export function NewExercise() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  return user ? <NewExerciseScreen user={user} /> : null;
}

/** Errores del primer registro: el repositorio los manda con prefijo `entry.` (DATA-6). */
function entryErrors(fields: Record<string, string>): EntryErrors {
  const errors: EntryErrors = {};
  for (const key of ['rmKg', 'reps', 'date', 'comment'] as const) {
    const message = fields[`entry.${key}`];
    if (message) errors[key] = message;
  }
  return errors;
}

function NewExerciseScreen({ user }: { user: SessionUser }) {
  const { exercises } = useRepositories();
  const navigate = useNavigate();
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  // 003 plan FE-3, decisión 7: tras crear, la pantalla queda bloqueada hasta
  // desmontarse. La navegación es una transición: un toque que cae antes del
  // cambio de pantalla no tiene que crear otro ejercicio.
  const created = useRef(false);
  const [form, setForm] = useState<NewExerciseForm>(() => ({
    name: '',
    gimnastico: false,
    observacion: '',
    dolor: false,
    entry: { rm: '', reps: '', date: todayLocal(), comment: '' },
  }));
  const errors = useMemo(() => entryErrors(action.fields), [action.fields]);

  const set = (patch: Partial<NewExerciseForm>) => setForm((prev) => ({ ...prev, ...patch }));
  const setEntry = (patch: Partial<EntryFormValues>) =>
    setForm((prev) => ({ ...prev, entry: { ...prev.entry, ...patch } }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (created.current) return;
    void action.run('save', async () => {
      // Resuelve con el id local sin esperar al servidor (EJE-A11, spec 006).
      const { value: id } = await exercises(user.uid).create(exerciseFormToInput(form));
      created.current = true;
      navigate(`/exercises/${encodeURIComponent(id)}`);
    });
  }

  return (
    <div className="bv-stack">
      <BackLink to="/">Ejercicios</BackLink>
      <h1 className="title-xl">Nuevo ejercicio</h1>
      {action.error && <Alert announce>{action.error.message}</Alert>}

      <form
        ref={formRef}
        className="bv-stack bv-stack--form"
        noValidate
        onSubmit={handleSubmit}
        onKeyDown={advanceOnEnter}
      >
        <Field label="Nombre" error={action.fields.name}>
          {(control) => (
            <input
              {...control}
              name="name"
              autoComplete="off"
              autoCapitalize="words"
              enterKeyHint="next"
              // biome-ignore lint/a11y/noAutofocus: EJE-A9 pide foco automático: es lo único que se viene a hacer.
              autoFocus
              required
              maxLength={LIMITS.exerciseName.max}
              placeholder="Ej: Clean, Back squat, Muscle-up…"
              value={form.name}
              onChange={(event) => set({ name: event.target.value })}
            />
          )}
        </Field>

        <Check
          boxed
          title="Ejercicio gimnástico"
          hint="Sin cálculo de cargas. Registra el máximo de repeticiones (opcional)."
          checked={form.gimnastico}
          onChange={(event) => set({ gimnastico: event.target.checked })}
        />

        <EntryFields
          gimnastico={form.gimnastico}
          values={form.entry}
          errors={errors}
          onChange={setEntry}
        />

        <Field label="Observación (opcional)" error={action.fields.observacion}>
          {(control) => (
            <textarea
              {...control}
              className={`${control.className} bv-field__textarea`}
              name="observacion"
              maxLength={LIMITS.observacion.max}
              rows={3}
              value={form.observacion}
              onChange={(event) => set({ observacion: event.target.value })}
            />
          )}
        </Field>

        <Check
          tone="danger"
          title="Genera dolor"
          hint="(lesión o molestia)"
          checked={form.dolor}
          onChange={(event) => set({ dolor: event.target.checked })}
        />

        <Button type="submit" variant="primary" size="lg" full loading={action.busy === 'save'}>
          Guardar ejercicio
        </Button>
      </form>
    </div>
  );
}
