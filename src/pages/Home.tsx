import { useId, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useHomeSearch } from '../app/homeSearch';
import { type SessionUser, useSession } from '../app/session';
import {
  filterByQuery,
  isNew,
  SORT_OPTIONS,
  type SortOption,
  sortExercises,
  splitByMark,
} from '../domain/exercises';
import type { ExerciseListItem } from '../domain/models';
import { useExercises } from '../hooks/useExercises';
import { useSort } from '../hooks/useSort';
import { Alert } from '../ui/Alert';
import { AppHeader } from '../ui/AppHeader';
import { Badge } from '../ui/Badge';
import { Button } from '../ui/Button';
import { ButtonLink } from '../ui/ButtonLink';
import { EmptyState } from '../ui/EmptyState';
import { ExerciseRow } from '../ui/ExerciseRow';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { InstallButton } from '../ui/InstallButton';
import { Modal } from '../ui/Modal';
import { Screen } from '../ui/Screen';
import { Skeleton } from '../ui/Skeleton';

const NEW_EXERCISE = '/exercises/new';

const SORT_LABELS: Record<SortOption, string> = {
  name: 'Nombre',
  load: 'Carga',
  updated: 'Última actualización',
  unmarked: 'Sin marca',
};

/** `/` — Mis ejercicios (EJE-A3..A8, A23..A25, design-system/01-paginas.md). */
export function Home() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  return user ? <HomeContent user={user} /> : null;
}

function HomeContent({ user }: { user: SessionUser }) {
  const { items, error } = useExercises(user.uid);
  // Sigue al volver de un ejercicio (EJE-A23, USO-A17).
  const [query, setQuery] = useHomeSearch();
  const searchRef = useRef<HTMLInputElement>(null);
  const [sort, setSort] = useSort();
  const [sortOpen, setSortOpen] = useState(false);
  // Primero el filtro, después el orden (003 tech) y al final los grupos (USO-A10).
  const { marked, unmarked } = useMemo(
    () => splitByMark(items ? sortExercises(filterByQuery(items, query), sort) : []),
    [items, query, sort],
  );

  const markedGroup = { title: 'Con marca', items: marked };
  const unmarkedGroup = { title: 'Sin marca', items: unmarked };
  const groups = (
    sort === 'unmarked' ? [unmarkedGroup, markedGroup] : [markedGroup, unmarkedGroup]
  ).filter((group) => group.items.length > 0);

  function chooseSort(next: SortOption) {
    setSort(next);
    setSortOpen(false);
  }

  function clearSearch() {
    setQuery('');
    searchRef.current?.focus();
  }

  return (
    <Screen header={<AppHeader install={<InstallButton />} />}>
      <div>
        <div className="bv-greeting">
          <p className="caption bv-greeting__text">Hola, {user.alias}</p>
          {/* MEJ-A1: solo con el rol confirmado; el `false` provisorio no lo muestra. */}
          {user.isAdmin && <Badge tone="selected">ADMINISTRADOR</Badge>}
        </div>
        <div className="bv-home-title">
          <h1 className="title-xl">Tus ejercicios</h1>
          {/* USO-A16: siempre visible, también mientras carga o con una búsqueda vacía. */}
          <Link
            to={NEW_EXERCISE}
            className="bv-icon-button"
            data-tone="accent"
            aria-label="Nuevo ejercicio"
          >
            <Icon name="plus" />
          </Link>
        </div>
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
          {groups.length === 0 ? (
            <div className="bv-empty">
              <p className="bv-empty__text">
                No hay ejercicios que coincidan con «{query.trim()}».
              </p>
              <Button variant="secondary" onClick={clearSearch}>
                Limpiar búsqueda
              </Button>
            </div>
          ) : (
            groups.map((group, index) => {
              // El título solo separa: con un grupo solo no dice nada, y lo que tiene marca
              // no lo necesita cuando va primero (USO-A10).
              const titled = groups.length > 1 && (index > 0 || sort === 'unmarked');
              return titled ? (
                <TitledList key={group.title} {...group} user={user} />
              ) : (
                <ExerciseList key={group.title} items={group.items} user={user} />
              );
            })
          )}
        </>
      )}
    </Screen>
  );
}

function TitledList({
  title,
  items,
  user,
}: {
  title: string;
  items: ExerciseListItem[];
  user: SessionUser;
}) {
  const id = useId();
  return (
    <section className="bv-stack bv-stack--tight" aria-labelledby={id}>
      <h2 className="title-md bv-list-title" id={id}>
        {title}
      </h2>
      <ExerciseList items={items} user={user} />
    </section>
  );
}

function ExerciseList({ items, user }: { items: ExerciseListItem[]; user: SessionUser }) {
  return (
    <ul className="bv-stack bv-stack--tight bv-list">
      {items.map((item) => (
        <li key={item.id}>
          <ExerciseRow item={item} isNew={isNew(item, user.accountCreatedAt)} />
        </li>
      ))}
    </ul>
  );
}

/** Tres filas fantasma del alto exacto de `ExerciseRow` (tech §6). */
function LoadingList() {
  return (
    <div className="bv-stack bv-stack--tight" aria-busy="true">
      <Skeleton height={103} radius="lg" />
      <Skeleton height={103} radius="lg" />
      <Skeleton height={103} radius="lg" />
    </div>
  );
}
