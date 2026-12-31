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
import { Button } from '../ui/Button';
import { EntryFields, entryErrorsFrom } from '../ui/EntryFields';
import { Check, Field } from '../ui/Field';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';

/**
 * `/exercises/new` — alta con su primera marca (EJE-A9..A11). El profe elige con
 * «Ejercicio público» si va al catálogo (CAT-A3) o queda como propio (MEJ-A5).
 */
export function NewExercise() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  if (!user) return null;
  return <NewExerciseScreen user={user} />;
}

function NewExerciseScreen({ user }: { user: SessionUser }) {
  const { exercises, catalog } = useRepositories();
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
  // MEJ-A5: marcada por defecto. El estado vive acá: cambiarla no borra lo tipeado.
  const [isPublic, setIsPublic] = useState(true);
  // El rol llega después del primer render (sesión, DATA-11): un atleta nunca publica.
  const toCatalog = user.isAdmin && isPublic;
  const errors = useMemo(() => entryErrorsFrom(action.fields, 'entry.'), [action.fields]);

  const set = (patch: Partial<NewExerciseForm>) => setForm((prev) => ({ ...prev, ...patch }));
  const setEntry = (patch: Partial<EntryFormValues>) =>
    setForm((prev) => ({ ...prev, entry: { ...prev.entry, ...patch } }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (created.current) return;
    void action.run('save', async () => {
      // Los repositorios recortan y validan; resuelven con el id local sin esperar
      // al servidor (EJE-A11, CAT-A3, spec 006).
      const { value: id } = toCatalog
        ? await catalog.create({
            name: form.name,
            gimnastico: form.gimnastico,
            observacion: form.observacion,
          })
        : await exercises(user.uid).create(exerciseFormToInput(form));
      created.current = true;
      // COM-A5: el detalle ofrece compartir la primera marca; en el del catálogo no hay.
      const state = toCatalog ? null : { created: true };
      navigate(`/exercises/${encodeURIComponent(id)}`, { state });
    });
  }

  return (
    <Screen
      header={
        <PageHeader title="Nuevo ejercicio" back={{ to: '/', label: 'Volver a Ejercicios' }} />
      }
    >
      {action.error && <Alert announce>{action.error.message}</Alert>}

      <form
        ref={formRef}
        className="bv-stack bv-stack--form"
        noValidate
        onSubmit={handleSubmit}
        onKeyDown={advanceOnEnter}
      >
        {/* Primero: decide qué campos siguen abajo (MEJ-A5). */}
        {user.isAdmin && (
          <Check
            boxed
            title="Ejercicio público"
            hint="Lo ven todos los atletas de la app."
            checked={isPublic}
            onChange={(event) => setIsPublic(event.target.checked)}
          />
        )}

        <NameField
          error={action.fields.name}
          value={form.name}
          onChange={(name) => set({ name })}
        />
        <GimnasticoCheck checked={form.gimnastico} onChange={(gimnastico) => set({ gimnastico })} />

        {/* CAT-A3: el del catálogo no lleva registro ni «Genera dolor». */}
        {!toCatalog && (
          <EntryFields
            gimnastico={form.gimnastico}
            values={form.entry}
            errors={errors}
            onChange={setEntry}
          />
        )}

        <ObservacionField
          error={action.fields.observacion}
          value={form.observacion}
          onChange={(observacion) => set({ observacion })}
        />

        {!toCatalog && (
          <Check
            tone="danger"
            title="Genera dolor"
            hint="(lesión o molestia)"
            checked={form.dolor}
            onChange={(event) => set({ dolor: event.target.checked })}
          />
        )}

        <Button type="submit" variant="primary" size="lg" full loading={action.busy === 'save'}>
          Guardar ejercicio
        </Button>
      </form>
    </Screen>
  );
}

type TextFieldProps = {
  error: string | undefined;
  value: string;
  onChange: (value: string) => void;
};

function NameField({ error, value, onChange }: TextFieldProps) {
  return (
    <Field label="Nombre" error={error}>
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
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}

function GimnasticoCheck({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <Check
      boxed
      title="Ejercicio gimnástico"
      hint="Sin cálculo de cargas. Registra el máximo de repeticiones (opcional)."
      checked={checked}
      onChange={(event) => onChange(event.target.checked)}
    />
  );
}

function ObservacionField({ error, value, onChange }: TextFieldProps) {
  return (
    <Field label="Observación (opcional)" error={error}>
      {(control) => (
        <textarea
          {...control}
          className={`${control.className} bv-field__textarea`}
          name="observacion"
          maxLength={LIMITS.observacion.max}
          rows={3}
          value={value}
          onChange={(event) => onChange(event.target.value)}
        />
      )}
    </Field>
  );
}
