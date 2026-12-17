import { useId, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { type SessionUser, useSession } from '../app/session';
import type { AthleteExercise } from '../domain/athletes';
import { hasShownMark } from '../domain/exercises';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import type { ExerciseListItem } from '../domain/models';
import {
  evolution,
  formatPercent,
  PERIODS,
  type Period,
  periodStart,
  type StatsRow,
  summarize,
} from '../domain/stats';
import { useAthleteExercises, useAthletes } from '../hooks/useAthletes';
import { useStats } from '../hooks/useStats';
import { Alert } from '../ui/Alert';
import { BackLink } from '../ui/BackLink';
import { ExerciseRow } from '../ui/ExerciseRow';
import { Field } from '../ui/Field';
import { Icon } from '../ui/Icons';
import { ProgressChart } from '../ui/ProgressChart';
import { Segmented } from '../ui/Segmented';
import { Skeleton } from '../ui/Skeleton';

/** `/estadisticas` — evolución por período y RM por ejercicio (spec 011). */
export function StatsPage() {
  const { user } = useSession();
  // RequireAuth no deja llegar sin sesión; el chequeo es para el tipo.
  return user ? <StatsContent user={user} /> : null;
}

type View = 'mine' | 'athletes';

const VIEWS: readonly { value: View; label: string }[] = [
  { value: 'mine', label: 'Mías' },
  { value: 'athletes', label: 'Atletas' },
];

function StatsContent({ user }: { user: SessionUser }) {
  // MEJ-A9: «Mías» por defecto; el selector es solo del profe.
  const [view, setView] = useState<View>('mine');
  const athletes = user.isAdmin && view === 'athletes';
  return (
    <div className="bv-stack">
      <BackLink to="/cuenta">Tu cuenta</BackLink>
      <h1 className="title-xl">Estadísticas</h1>
      {user.isAdmin && (
        <Segmented label="Estadísticas de" options={VIEWS} value={view} onChange={setView} full />
      )}
      {athletes ? <AthletesStats adminUid={user.uid} /> : <MyStats user={user} />}
    </div>
  );
}

/** Spec 011: las estadísticas propias. */
function MyStats({ user }: { user: SessionUser }) {
  const { items, details, loading, error } = useStats(user.uid);
  // STA-A2: «Todo» por defecto, no se recuerda entre visitas.
  const [period, setPeriod] = useState<Period>('all');
  const evolutionId = useId();
  const rmId = useId();

  const marked = useMemo(() => (items ?? []).filter(hasShownMark), [items]);
  const summary = useMemo(() => {
    const start = periodStart(todayLocal(), period);
    const rows: StatsRow[] = marked.flatMap((item) => {
      const detail = details[item.id];
      if (!detail) return [];
      return [
        {
          id: item.id,
          name: item.name,
          gimnastico: detail.gimnastico,
          evolution: evolution(detail.entries, detail.gimnastico, start),
        },
      ];
    });
    return summarize(rows);
  }, [marked, details, period]);

  // Esqueletos solo en la primera carga: sumar un ejercicio no vuelve a mostrarlos.
  const firstLoad = loading && Object.keys(details).length === 0;

  return (
    <>
      {error && <Alert announce>{error.message}</Alert>}

      <section className="bv-stack bv-stack--tight" aria-labelledby={evolutionId}>
        <h2 className="title-md bv-stats__heading" id={evolutionId}>
          Evolución
        </h2>
        <div className="bv-stats__period">
          <Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} full />
        </div>
        {firstLoad ? (
          !error && <Loading />
        ) : summary.average === null ? (
          <p className="bv-stats__empty">Todavía no hay marcas para comparar en este período.</p>
        ) : (
          <>
            <div className="bv-card bv-stats__summary">
              <p className="caption bv-stats__caption">Promedio</p>
              <p className="display-lg bv-num bv-stats__average">
                {formatPercent(summary.average)}
              </p>
              <p className="caption bv-stats__caption">
                en {summary.count} {summary.count === 1 ? 'ejercicio' : 'ejercicios'}
              </p>
            </div>
            <ul className="bv-stack bv-stack--tight bv-list">
              {summary.rows.map((row) => (
                <li key={row.id}>
                  <EvolutionRow row={row} />
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section className="bv-stack bv-stack--tight" aria-labelledby={rmId}>
        <h2 className="title-md bv-stats__heading" id={rmId}>
          RM por ejercicio
        </h2>
        {items === undefined ? (
          !error && <Loading />
        ) : marked.length === 0 ? (
          <p className="bv-stats__empty">Todavía no registraste ningún RM.</p>
        ) : (
          <ul className="bv-stack bv-stack--tight bv-list">
            {marked.map((item: ExerciseListItem) => (
              <li key={item.id}>
                <ExerciseRow item={item} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

/**
 * MEJ-A10, A12, A13: un atleta activo a la vez, con el RM, el % y el gráfico de cada
 * ejercicio. Los registros se piden recién al elegirlo.
 */
function AthletesStats({ adminUid }: { adminUid: string }) {
  const { athletes, error } = useAthletes(adminUid);
  const [chosen, setChosen] = useState<string | null>(null);
  const [period, setPeriod] = useState<Period>('all');
  const athlete = athletes?.find((a) => a.uid === chosen) ?? athletes?.[0];
  const { exercises, error: loadError } = useAthleteExercises(athlete?.uid);

  if (error) return <Alert announce>{error.message}</Alert>;
  if (!athletes) return <Loading />;
  if (!athlete) return <p className="bv-stats__empty">Todavía ningún atleta registró marcas.</p>;
  const start = periodStart(todayLocal(), period);

  return (
    <>
      <Field label="Atleta" suffix="▾">
        {(control) => (
          <select
            {...control}
            className={`${control.className} bv-field__select`}
            value={athlete.uid}
            onChange={(event) => setChosen(event.target.value)}
          >
            {athletes.map((a) => (
              <option key={a.uid} value={a.uid}>
                {a.alias}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="bv-stats__period">
        <Segmented label="Período" options={PERIODS} value={period} onChange={setPeriod} full />
      </div>
      {loadError ? (
        <Alert announce>{loadError.message}</Alert>
      ) : exercises ? (
        <ul className="bv-stack bv-stack--tight bv-list">
          {exercises.map((exercise) => (
            <li key={exercise.id}>
              <AthleteExerciseCard exercise={exercise} start={start} />
            </li>
          ))}
        </ul>
      ) : (
        <Loading />
      )}
    </>
  );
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

const STATUS_TEXT = {
  single: 'Una sola marca',
  stale: 'Sin marcas en el período',
} as const;

/** STA-A4, A5: nombre, % con signo y «base → vigente»; toda la fila lleva al detalle. */
function EvolutionRow({ row }: { row: StatsRow }) {
  const { evolution: evo } = row;
  const unit = row.gimnastico ? 'reps' : 'kg';
  return (
    <Link className="bv-row" to={`/exercises/${encodeURIComponent(row.id)}`}>
      <span className="bv-row__main">
        <span className="bv-row__name">
          <span>{row.name}</span>
        </span>
        {evo.status === 'ok' && (
          <span className="bv-row__meta bv-num">
            {formatNumber(evo.base)} → {formatNumber(evo.current)} {unit}
          </span>
        )}
      </span>
      {evo.status === 'ok' ? (
        <span className="bv-row__value bv-num">{formatPercent(evo.percent)}</span>
      ) : (
        evo.status !== 'none' && (
          <span className="bv-row__empty bv-stats__status">{STATUS_TEXT[evo.status]}</span>
        )
      )}
      <Icon name="chevron-right" className="bv-row__chevron" />
    </Link>
  );
}

function Loading() {
  return (
    <div className="bv-stack bv-stack--tight" aria-busy="true">
      <Skeleton height={81} radius="lg" />
      <Skeleton height={81} radius="lg" />
    </div>
  );
}
