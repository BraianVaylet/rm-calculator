import { useId, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { type SessionUser, useSession } from '../app/session';
import { hasShownMark } from '../domain/exercises';
import { formatNumber, todayLocal } from '../domain/format';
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
import { useAthletes } from '../hooks/useAthletes';
import { useStats } from '../hooks/useStats';
import { Alert } from '../ui/Alert';
import { ExerciseRow } from '../ui/ExerciseRow';
import { Icon } from '../ui/Icons';
import { PageHeader } from '../ui/PageHeader';
import { Screen } from '../ui/Screen';
import { Segmented } from '../ui/Segmented';
import { AthletesStats } from './StatsAthletes';
import { Loading, STATUS_TEXT } from './statsShared';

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

/** LEC-A2: cómo se ven las marcas de los atletas. */
type Group = 'athlete' | 'exercise';

const GROUPS: readonly { value: Group; label: string }[] = [
  { value: 'athlete', label: 'Por atleta' },
  { value: 'exercise', label: 'Por ejercicio' },
];

function StatsContent({ user }: { user: SessionUser }) {
  const [params, setParams] = useSearchParams();
  // MEJ-A9: «Mías» por defecto; «Atletas» es solo del profe, aunque la dirección lo pida.
  // ATL-A5, LEC-A5: la vista vive en la dirección (`?vista=atletas`, `?vista=ejercicios`).
  const group: Group | null = !user.isAdmin
    ? null
    : params.get('vista') === 'atletas'
      ? 'athlete'
      : params.get('vista') === 'ejercicios'
        ? 'exercise'
        : null;
  const view: View = group ? 'athletes' : 'mine';
  const openUid = group === 'athlete' ? params.get('atleta') : null;
  const openExercise = group === 'exercise' ? params.get('ejercicio') : null;
  const list = useAthletes(group ? user.uid : null);
  // ATL-A5: el alias sale de la lista; un uid ajeno a ella no se lee.
  const athlete = openUid ? list.athletes?.find((a) => a.uid === openUid) : undefined;
  const exercise = openExercise ? list.exercises?.find((e) => e.id === openExercise) : undefined;
  const loadingList = !list.athletes && !list.error;
  const titleRef = useRef<HTMLHeadingElement>(null);

  function changeView(next: View) {
    setParams(next === 'athletes' ? { vista: 'atletas' } : {}, { replace: true });
  }

  function changeGroup(next: Group) {
    setParams({ vista: next === 'exercise' ? 'ejercicios' : 'atletas' }, { replace: true });
  }

  return (
    <Screen
      header={
        openUid !== null ? (
          // ATL-A4, USO-A14: un atleta es una pantalla más adentro, con su alias de título.
          <PageHeader
            titleRef={titleRef}
            title={athlete?.alias ?? (loadingList ? null : 'Atleta')}
            back={{ to: '/estadisticas?vista=atletas', label: 'Volver a Atletas' }}
          />
        ) : openExercise !== null ? (
          // LEC-A4: igual que un atleta; vuelve a la lista de ejercicios.
          <PageHeader
            titleRef={titleRef}
            title={exercise?.name ?? (loadingList ? null : 'Ejercicio')}
            back={{ to: '/estadisticas?vista=ejercicios', label: 'Volver a Atletas' }}
          />
        ) : (
          <PageHeader
            titleRef={titleRef}
            title="Estadísticas"
            back={{ to: '/', label: 'Volver a Ejercicios' }}
          />
        )
      }
    >
      {user.isAdmin && openUid === null && openExercise === null && (
        <Segmented
          label="Estadísticas de"
          options={VIEWS}
          value={view}
          onChange={changeView}
          full
        />
      )}
      {group && openUid === null && openExercise === null && (
        <Segmented label="Ver" options={GROUPS} value={group} onChange={changeGroup} full />
      )}
      {group ? (
        <AthletesStats
          list={list}
          openUid={openUid}
          athlete={athlete}
          byExercise={group === 'exercise' ? { openId: openExercise, exercise } : null}
          titleRef={titleRef}
        />
      ) : (
        <MyStats user={user} />
      )}
    </Screen>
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
