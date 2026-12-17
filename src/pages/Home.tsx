import { useMemo, useRef, useState } from 'react';
import { type SessionUser, useSession } from '../app/session';
import { filterByQuery, SORT_OPTIONS, type SortOption, sortExercises } from '../domain/exercises';
import { useExercises } from '../hooks/useExercises';
import { useSort } from '../hooks/useSort';
import { Alert } from '../ui/Alert';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { EmptyState } from '../ui/EmptyState';
import { ExerciseRow } from '../ui/ExerciseRow';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { Modal } from '../ui/Modal';
import { Skeleton } from '../ui/Skeleton';

const NEW_EXERCISE = '/exercises/new';

const SORT_LABELS: Record<SortOption, string> = {
  name: 'Nombre',
  load: 'Carga',
  updated: 'Última actualización',
};

/** `/` — Mis ejercicios (EJE-A3..A8, A23..A25, design-system/01-paginas.md). */
export function Home() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  return user ? <HomeContent user={user} /> : null;
}

function HomeContent({ user }: { user: SessionUser }) {
  const { items, error } = useExercises(user.uid);
  // Vive en la pantalla: al salir de la Home se pierde (EJE-A23).
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [sort, setSort] = useSort();
  const [sortOpen, setSortOpen] = useState(false);
  // Primero el filtro y después el orden (003 tech).
  const shown = useMemo(
    () => (items ? sortExercises(filterByQuery(items, query), sort) : []),
    [items, query, sort],
  );

  function chooseSort(next: SortOption) {
    setSort(next);
    setSortOpen(false);
  }

  function clearSearch() {
    setQuery('');
    searchRef.current?.focus();
  }

  return (
    <div className="bv-stack">
      <div>
        <div className="bv-greeting">
          <p className="caption bv-greeting__text">Hola, {user.alias}</p>
          {/* MEJ-A1: solo con el rol confirmado; el `false` provisorio no lo muestra. */}
          {user.isAdmin && <Badge tone="selected">ADMINISTRADOR</Badge>}
        </div>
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
          <div className="bv-list-tools">
            <div className="bv-search">
              <input
                ref={searchRef}
                type="search"
                className="bv-field__input bv-search__input"
                aria-label="Buscar ejercicio"
                placeholder="Buscar…"
                autoComplete="off"
                enterKeyHint="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
              {query && (
                <IconButton
                  label="Borrar búsqueda"
                  className="bv-search__clear"
                  onClick={clearSearch}
                >
                  <Icon name="close" />
                </IconButton>
              )}
            </div>
            <Button className="bv-list-tools__sort" onClick={() => setSortOpen(true)}>
              Ordenar: {SORT_LABELS[sort]}
            </Button>
          </div>
          <Modal open={sortOpen} title="Ordenar por" onClose={() => setSortOpen(false)}>
            <div className="bv-stack bv-stack--tight">
              {SORT_OPTIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  className="bv-hrow bv-sort-option"
                  aria-pressed={option === sort}
                  data-autofocus={option === sort ? '' : undefined}
                  onClick={() => chooseSort(option)}
                >
                  {SORT_LABELS[option]}
                </button>
              ))}
            </div>
          </Modal>
          {shown.length === 0 ? (
            <div className="bv-empty">
              <p className="bv-empty__text">
                No hay ejercicios que coincidan con «{query.trim()}».
              </p>
              <Button variant="secondary" onClick={clearSearch}>
                Limpiar búsqueda
              </Button>
            </div>
          ) : (
            <ul className="bv-stack bv-stack--tight bv-list">
              {shown.map((item) => (
                <li key={item.id}>
                  <ExerciseRow item={item} />
                </li>
              ))}
            </ul>
          )}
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
