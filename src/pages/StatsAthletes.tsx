import { type RefObject, useEffect, useMemo, useRef, useState } from 'react';
import {
  ATHLETE_SORTS,
  type AthleteCounts,
  type AthleteExercise,
  type AthleteSort,
  type AthleteSummary,
  type ExerciseMarks,
  filterAthletes,
  sortAthletes,
} from '../domain/athletes';
import type { AppError } from '../domain/errors';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import { evolution, formatPercent, PERIODS, type Period, periodStart } from '../domain/stats';
import { useAthleteSort } from '../hooks/useAthleteSort';
import { useAthleteExercises, type useAthletes } from '../hooks/useAthletes';
import { Alert } from '../ui/Alert';
import { AthleteRow } from '../ui/AthleteRow';
import { Button } from '../ui/Button';
import { IconButton } from '../ui/IconButton';
import { Icon } from '../ui/Icons';
import { ProgressChart } from '../ui/ProgressChart';
import { Segmented } from '../ui/Segmented';
import { ExercisesStats } from './StatsExercises';
import { LastUpdate, Loading, NOBODY_ENABLED, ReadError, STATUS_TEXT } from './statsShared';

/** Alto de `AthleteRow`: nombre y dos líneas de meta. */
const ROW_HEIGHT = 101;

type AthletesStatsProps = {
  list: ReturnType<typeof useAthletes>;
  /** `?atleta=` de la dirección, o `null` en la lista. */
  openUid: string | null;
  /** El de `openUid`; `undefined` si no está entre los activos (ATL-A5). */
  athlete: AthleteSummary | undefined;
  /** «Por ejercicio» (LEC-A2), con el abierto si lo hay; `null` en «Por atleta». */
  byExercise: { openId: string | null; exercise: ExerciseMarks | undefined } | null;
  /** El título del encabezado: recibe el foco al abrir un atleta (ATL-A4). */
  titleRef: RefObject<HTMLHeadingElement | null>;
};

/**
 * «Atletas» del profe (spec 014): la lista buscable y, con `?atleta=`, la vista de uno. Y
 * «Por ejercicio» (spec 017), con la misma lectura.
 * No se desmonta al abrir o cerrar un atleta ni al cambiar de vista: la búsqueda, el orden,
 * el período y los atletas ya leídos siguen (ATL-A4, MEJ-A13).
 */
export function AthletesStats({
  list,
  openUid,
  athlete,
  byExercise,
  titleRef,
}: AthletesStatsProps) {
  const { athletes, exercises, access, counts, readAt, error } = list;
  // ACC-A13: están vacías por el código y no por falta de marcas.
  const nobodyEnabled = access != null && !access.members.some((member) => member.enabled);
  const loaded = useAthleteExercises(athlete?.uid);
  // Viven acá y no en la lista o la vista: siguen al abrir y cerrar un atleta (ATL-A4).
  const [query, setQuery] = useState('');
  const [sort, setSort] = useAthleteSort();
  const [period, setPeriod] = useState<Period>('all');
  // El último atleta abierto: al volver, su fila recibe el foco (ATL-A4). También al
  // entrar directo a su dirección (ATL-A5).
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (openUid !== null) lastOpened.current = openUid;
  }, [openUid]);

  if (error) {
    return (
      <ReadError error={error} retrying={list.retrying} onRetry={list.retry} titleRef={titleRef} />
    );
  }
  if (byExercise) {
    return (
      <ExercisesStats
        exercises={exercises}
        nobodyEnabled={nobodyEnabled}
        readAt={readAt}
        {...byExercise}
        titleRef={titleRef}
      />
    );
  }
  if (openUid !== null) {
    if (!athletes) return <Loading />;
    return (
      <AthleteView
        athlete={athlete}
        {...loaded}
        period={period}
        onPeriodChange={setPeriod}
        titleRef={titleRef}
      />
    );
  }
  if (!athletes) return <Loading height={ROW_HEIGHT} />;
  return (
    <>
      <LastUpdate readAt={readAt} />
      {counts && <AthleteCount {...counts} hasCode={access !== null} listed={athletes.length} />}
      {athletes.length === 0 ? (
        <p className="bv-stats__empty">
          {nobodyEnabled ? NOBODY_ENABLED : 'Todavía ningún atleta registró marcas.'}
        </p>
      ) : (
        <AthleteList
          athletes={athletes}
          query={query}
          onQueryChange={setQuery}
          sort={sort}
          onSortChange={setSort}
          lastOpened={lastOpened}
        />
      )}
    </>
  );
}

/** ATL-A8. La lista de abajo es solo de quienes tienen marcas: si falta alguno, se explica. */
function AthleteCount({
  active,
  inactive,
  hasCode,
  listed,
}: AthleteCounts & {
  hasCode: boolean;
  /** Cuántos muestra la lista sin buscar. */
  listed: number;
}) {
  const missing = listed > 0 ? active - listed : 0;
  return (
    <section className="bv-card bv-count" aria-label="Cantidad de atletas">
      <dl className="bv-count__values">
        <div>
          <dt>Activos</dt>
          <dd>{active}</dd>
        </div>
        <div>
          <dt>Inactivos</dt>
          <dd>{inactive}</dd>
        </div>
      </dl>
      <p className="caption bv-count__note">
        {hasCode
          ? 'Activos son los que cargaron el código de acceso.'
          : 'Sin un código de acceso publicado, todos cuentan como activos.'}
        {missing > 0 &&
          (missing === 1
            ? ' En la lista falta 1, que todavía no tiene marcas.'
            : ` En la lista faltan ${missing}, que todavía no tienen marcas.`)}
      </p>
    </section>
  );
}

function AthleteList({
  athletes,
  query,
  onQueryChange,
  sort,
  onSortChange,
  lastOpened,
}: {
  athletes: AthleteSummary[];
  query: string;
  onQueryChange: (query: string) => void;
  sort: AthleteSort;
  onSortChange: (sort: AthleteSort) => void;
  /** Se escribe al abrir un atleta y se consume al volver a montar la lista. */
  lastOpened: RefObject<string | null>;
}) {
  const searchRef = useRef<HTMLInputElement>(null);
  const rows = useRef(new Map<string, HTMLAnchorElement>());

  // ATL-A4: al volver de un atleta, el foco queda en su fila y la fila a la vista. Si la
  // fila no está (un uid ajeno a la lista), en el buscador: nunca en <body>.
  useEffect(() => {
    const uid = lastOpened.current;
    lastOpened.current = null;
    if (!uid) return;
    const row = rows.current.get(uid);
    if (!row) {
      searchRef.current?.focus();
      return;
    }
    row.focus();
    // jsdom no lo implementa.
    row.scrollIntoView?.({ block: 'center' });
  }, [lastOpened]);
  // Primero el filtro y después el orden, como en la Home.
  const shown = useMemo(
    () => sortAthletes(filterAthletes(athletes, query), sort),
    [athletes, query, sort],
  );

  function clearSearch() {
    onQueryChange('');
    searchRef.current?.focus();
  }

  return (
    <>
      <div className="bv-list-tools">
        <div className="bv-search">
          <input
            ref={searchRef}
            type="search"
            className="bv-field__input bv-search__input"
            aria-label="Buscar atleta"
            placeholder="Buscar…"
            autoComplete="off"
            enterKeyHint="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
          />
          {query && (
            <IconButton label="Borrar búsqueda" className="bv-search__clear" onClick={clearSearch}>
              <Icon name="close" />
            </IconButton>
          )}
        </div>
      </div>
      <Segmented label="Orden" options={ATHLETE_SORTS} value={sort} onChange={onSortChange} full />
      {shown.length === 0 ? (
        <div className="bv-empty">
          <p className="bv-empty__text">No hay atletas que coincidan con «{query.trim()}».</p>
          <Button variant="secondary" onClick={clearSearch}>
            Limpiar búsqueda
          </Button>
        </div>
      ) : (
        <ul className="bv-stack bv-stack--tight bv-list" aria-label="Atletas">
          {shown.map((athlete) => (
            <li key={athlete.uid}>
              <AthleteRow
                athlete={athlete}
                to={{ search: athleteSearch(athlete.uid) }}
                ref={(node) => {
                  if (node) rows.current.set(athlete.uid, node);
                  return () => {
                    rows.current.delete(athlete.uid);
                  };
                }}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** ATL-A4, A5: el período y una card por ejercicio; el alias va en el encabezado. */
function AthleteView({
  athlete,
  exercises,
  readAt,
  error,
  period,
  onPeriodChange,
  titleRef,
}: {
  /** `undefined` si no está entre los activos (ATL-A5). */
  athlete: AthleteSummary | undefined;
  exercises: AthleteExercise[] | undefined;
  readAt: number | undefined;
  error: AppError | null;
  period: Period;
  onPeriodChange: (period: Period) => void;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const start = periodStart(todayLocal(), period);
  // La vista reemplaza a la lista: el foco va al título (como `focusTitle` de AuthLayout).
  useEffect(() => titleRef.current?.focus(), [titleRef]);
  return (
    <>
      {!athlete ? (
        <NoMarks />
      ) : (
        <>
          <LastUpdate readAt={readAt} />
          <div className="bv-stats__period">
            <Segmented
              label="Período"
              options={PERIODS}
              value={period}
              onChange={onPeriodChange}
              full
            />
          </div>
          {error ? (
            <Alert announce>{error.message}</Alert>
          ) : !exercises ? (
            <Loading />
          ) : exercises.length === 0 ? (
            <NoMarks />
          ) : (
            <ul className="bv-stack bv-stack--tight bv-list">
              {exercises.map((exercise) => (
                <li key={exercise.id}>
                  <AthleteExerciseCard exercise={exercise} start={start} />
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </>
  );
}

function NoMarks() {
  return <p className="bv-stats__empty">Este atleta no tiene marcas.</p>;
}

function athleteSearch(uid: string) {
  return `?${new URLSearchParams({ vista: 'atletas', atleta: uid })}`;
}

function AthleteExerciseCard({
  exercise,
  start,
}: {
  exercise: AthleteExercise;
  start: ReturnType<typeof periodStart>;
}) {
  const { name, gimnastico, entries, current } = exercise;
  const evo = evolution(entries, gimnastico, start);
  return (
    <article className="bv-card bv-stack bv-stack--tight bv-athlete">
      <div className="bv-athlete__line">
        <h3 className="bv-card__title bv-athlete__name">{name}</h3>
        {evo.status === 'ok' ? (
          <span className="bv-row__value bv-num">{formatPercent(evo.percent)}</span>
        ) : (
          evo.status !== 'none' && (
            <span className="bv-row__empty bv-stats__status">{STATUS_TEXT[evo.status]}</span>
          )
        )}
      </div>
      <div className="bv-athlete__line">
        <span className="bv-row__meta">
          {gimnastico ? 'Marca del ' : 'RM del '}
          {formatDate(current.date)}
        </span>
        <span className="bv-row__value bv-num">
          <span>{formatNumber(current.value)}</span>
          <span className="bv-row__unit">{gimnastico ? ' reps' : ' kg'}</span>
        </span>
      </div>
      {/* GRA-A1: solo con 2 marcas o más. */}
      <ProgressChart entries={entries} gimnastico={gimnastico} />
    </article>
  );
}
