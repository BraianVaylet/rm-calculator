import { type SessionUser, useSession } from '../app/session';
import { useExercises } from '../hooks/useExercises';
import { Alert } from '../ui/Alert';
import { ButtonLink } from '../ui/ButtonLink';
import { EmptyState } from '../ui/EmptyState';
import { ExerciseRow } from '../ui/ExerciseRow';
import { Skeleton } from '../ui/Skeleton';

const NEW_EXERCISE = '/exercises/new';

/** `/` — Mis ejercicios (EJE-A3..A8, design-system/01-paginas.md). */
export function Home() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  return user ? <HomeContent user={user} /> : null;
}

function HomeContent({ user }: { user: SessionUser }) {
  const { items, error } = useExercises(user.uid);

  return (
    <div className="bv-stack">
      <div>
        <p className="caption bv-greeting">Hola, {user.alias}</p>
        <h1 className="title-xl">Tus ejercicios</h1>
      </div>

      {error && <Alert announce>{error.message}</Alert>}

      {items === undefined ? (
        !error && <LoadingList />
      ) : items.length === 0 ? (
        <EmptyState
          icon="barbell"
          title="Todavía no cargaste ejercicios"
          text="Registrá tu primer RM para empezar a calcular cargas."
          action={<ButtonLink to={NEW_EXERCISE}>Nuevo ejercicio</ButtonLink>}
        />
      ) : (
        <>
          <ul className="bv-stack bv-stack--tight bv-list">
            {items.map((item) => (
              <li key={item.id}>
                <ExerciseRow item={item} />
              </li>
            ))}
          </ul>
          <div className="bv-cta-bar bv-cta-bar--fixed">
            <ButtonLink to={NEW_EXERCISE} variant="primary" size="lg" full>
              Nuevo ejercicio
            </ButtonLink>
          </div>
        </>
      )}
    </div>
  );
}

/** Tres filas fantasma del alto exacto de `ExerciseRow` (tech §6). */
function LoadingList() {
  return (
    <div className="bv-stack bv-stack--tight" aria-busy="true">
      <Skeleton height={81} radius="lg" />
      <Skeleton height={81} radius="lg" />
      <Skeleton height={81} radius="lg" />
    </div>
  );
}
