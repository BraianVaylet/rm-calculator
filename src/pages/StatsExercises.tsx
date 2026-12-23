import { type RefObject, useEffect, useRef } from 'react';
import { Link } from 'react-router';
import { type AthleteMark, type ExerciseMarks, isStaleMark } from '../domain/athletes';
import { formatDate, formatNumber, todayLocal } from '../domain/format';
import { Icon } from '../ui/Icons';
import { LastUpdate, Loading, NOBODY_ENABLED } from './statsShared';

type ExercisesStatsProps = {
  /** De la misma lectura del día que la lista de atletas; `undefined` mientras carga (LEC-A6). */
  exercises: ExerciseMarks[] | undefined;
  /** Hay un código de acceso y no lo cargó nadie (ACC-A13). */
  nobodyEnabled: boolean;
  readAt: number | undefined;
  /** `?ejercicio=` de la dirección, o `null` en la lista. */
  openId: string | null;
  /** El de `openId`; `undefined` si no tiene marcas (LEC-A5). */
  exercise: ExerciseMarks | undefined;
  /** El título del encabezado: recibe el foco al abrir un ejercicio (LEC-A4). */
  titleRef: RefObject<HTMLHeadingElement | null>;
};

/** «Por ejercicio» (spec 017): los ejercicios del catálogo y, con `?ejercicio=`, sus marcas. */
export function ExercisesStats({
  exercises,
  nobodyEnabled,
  readAt,
  openId,
  exercise,
  titleRef,
}: ExercisesStatsProps) {
  // El último abierto, también si se entró por su dirección: al volver, su fila recibe el foco.
  const lastOpened = useRef<string | null>(null);
  useEffect(() => {
    if (openId !== null) lastOpened.current = openId;
  }, [openId]);

  if (!exercises) return <Loading />;
  return (
    <>
      <LastUpdate readAt={readAt} />
      {openId !== null ? (
        <ExerciseView exercise={exercise} titleRef={titleRef} />
      ) : exercises.length === 0 ? (
        <p className="bv-stats__empty">
          {nobodyEnabled ? NOBODY_ENABLED : 'Todavía no hay marcas en los ejercicios del catálogo.'}
        </p>
      ) : (
        <ExerciseList exercises={exercises} lastOpened={lastOpened} titleRef={titleRef} />
      )}
    </>
  );
}

function ExerciseList({
  exercises,
  lastOpened,
  titleRef,
}: {
  exercises: ExerciseMarks[];
  /** Se consume al volver a montar la lista. */
  lastOpened: RefObject<string | null>;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  const listRef = useRef<HTMLUListElement>(null);

  // LEC-A4: al volver, el foco queda en la fila que se abrió. Si no está en la lista, en el
  // título: nunca en <body>.
  useEffect(() => {
    const id = lastOpened.current;
    lastOpened.current = null;
    if (!id) return;
    const index = exercises.findIndex((e) => e.id === id);
    const row = listRef.current?.querySelectorAll('a')[index];
    (row ?? titleRef.current)?.focus();
    // jsdom no lo implementa.
    row?.scrollIntoView?.({ block: 'center' });
  }, [exercises, lastOpened, titleRef]);

  return (
    <ul ref={listRef} className="bv-stack bv-stack--tight bv-list" aria-label="Ejercicios">
      {exercises.map(({ id, name, marks }) => (
        <li key={id}>
          <Link
            className="bv-row"
            to={{ search: `?${new URLSearchParams({ vista: 'ejercicios', ejercicio: id })}` }}
          >
            <span className="bv-row__main">
              <span className="bv-row__name">
                <span>{name}</span>
              </span>
              <span className="bv-row__meta">
                {marks.length} {marks.length === 1 ? 'atleta' : 'atletas'}
              </span>
            </span>
            <Icon name="chevron-right" className="bv-row__chevron" />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ExerciseView({
  exercise,
  titleRef,
}: {
  exercise: ExerciseMarks | undefined;
  titleRef: RefObject<HTMLHeadingElement | null>;
}) {
  // La vista reemplaza a la lista: el foco va al título, como al abrir un atleta.
  useEffect(() => titleRef.current?.focus(), [titleRef]);
  if (!exercise) return <p className="bv-stats__empty">Este ejercicio no tiene marcas.</p>;
  const today = todayLocal();
  return (
    <ol className="bv-card bv-marks" aria-label="Marcas">
      {exercise.marks.map((mark) => (
        <li key={mark.uid} className="bv-marks__row">
          <Mark mark={mark} gimnastico={exercise.gimnastico} today={today} />
        </li>
      ))}
    </ol>
  );
}

/** No es un link: cada atleta que se abre gasta lecturas (spec 017, fuera de alcance). */
function Mark({
  mark,
  gimnastico,
  today,
}: {
  mark: AthleteMark;
  gimnastico: boolean;
  today: string;
}) {
  return (
    <>
      <span className="bv-row__main">
        <span className="bv-marks__alias">{mark.alias}</span>
        <span className="bv-row__meta">
          {gimnastico ? 'Marca del ' : 'RM del '}
          {formatDate(mark.date)}
        </span>
        {isStaleMark(mark.date, today) && <span className="bv-row__meta">Hace más de 90 días</span>}
      </span>
      <span className="bv-row__value bv-num">
        {formatNumber(mark.value)}
        <span className="bv-row__unit">{gimnastico ? ' reps' : ' kg'}</span>
      </span>
    </>
  );
}
