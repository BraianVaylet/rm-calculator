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
import { EntryFields, entryErrorsFrom } from '../ui/EntryFields';
import { Check, Field } from '../ui/Field';

/** `/exercises/new` — alta con su primera marca (EJE-A9..A11); la del profe va al catálogo (CAT-A3). */
export function NewExercise() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  if (!user) return null;
  // CAT-A3: lo que crea el profe va siempre al catálogo (DEC-4).
  return user.isAdmin ? <NewCatalogScreen /> : <NewExerciseScreen user={user} />;
}

/** Alta del profe en el catálogo (CAT-A3): sin registro ni «Genera dolor». */
function NewCatalogScreen() {
  const { catalog } = useRepositories();
  const navigate = useNavigate();
  const action = useAction<'save'>();
  const formRef = useFocusFirstInvalid(action.fields);
  const created = useRef(false);
  const [form, setForm] = useState({ name: '', gimnastico: false, observacion: '' });
  const set = (patch: Partial<typeof form>) => setForm((prev) => ({ ...prev, ...patch }));

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (created.current) return;
    void action.run('save', async () => {
      // El repositorio recorta y valida; resuelve con el id local sin esperar al servidor.
      const { value: id } = await catalog.create(form);
      created.current = true;
      navigate(`/exercises/${encodeURIComponent(id)}`);
    });
  }

  return (
    <div className="bv-stack">
      <BackLink to="/">Ejercicios</BackLink>
      <div className="bv-stack bv-stack--tight">
        <h1 className="title-xl">Nuevo ejercicio</h1>
        <p className="bv-page-hint">Lo ven todos los atletas de la app.</p>
      </div>
      {action.error && <Alert announce>{action.error.message}</Alert>}

      <form
        ref={formRef}
        className="bv-stack bv-stack--form"
        noValidate
        onSubmit={handleSubmit}
        onKeyDown={advanceOnEnter}
      >
        <NameField
          error={action.fields.name}
          value={form.name}
          onChange={(name) => set({ name })}
        />
        <GimnasticoCheck checked={form.gimnastico} onChange={(gimnastico) => set({ gimnastico })} />
        <ObservacionField
          error={action.fields.observacion}
          value={form.observacion}
          onChange={(observacion) => set({ observacion })}
        />
        <Button type="submit" variant="primary" size="lg" full loading={action.busy === 'save'}>
          Guardar ejercicio
        </Button>
      </form>
    </div>
  );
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
  const errors = useMemo(() => entryErrorsFrom(action.fields, 'entry.'), [action.fields]);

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
        <NameField
          error={action.fields.name}
          value={form.name}
          onChange={(name) => set({ name })}
        />
        <GimnasticoCheck checked={form.gimnastico} onChange={(gimnastico) => set({ gimnastico })} />

        <EntryFields
          gimnastico={form.gimnastico}
          values={form.entry}
          errors={errors}
          onChange={setEntry}
        />

        <ObservacionField
          error={action.fields.observacion}
          value={form.observacion}
          onChange={(observacion) => set({ observacion })}
        />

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
