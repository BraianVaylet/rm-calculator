import type { Ref } from 'react';
import { Link, type To } from 'react-router';
import type { AthleteSummary } from '../domain/athletes';
import { formatDate } from '../domain/format';
import { Icon } from './Icons';

type AthleteRowProps = {
  athlete: AthleteSummary;
  to: To;
  /** Estado del historial al abrirlo (ATL-A4: «Todos los atletas» vuelve con atrás). */
  state?: unknown;
  ref?: Ref<HTMLAnchorElement>;
};

/** Fila de «Atletas» (ATL-A1): toda la fila abre al atleta, como `ExerciseRow`. */
export function AthleteRow({ athlete, to, state, ref }: AthleteRowProps) {
  const { alias, lastMarkDate, exerciseCount } = athlete;
  return (
    <Link ref={ref} className="bv-row" to={to} state={state}>
      <span className="bv-row__main">
        <span className="bv-row__name">
          <span>{alias}</span>
        </span>
        <span className="bv-row__meta">Última marca {formatDate(lastMarkDate)}</span>
        <span className="bv-row__meta">
          {exerciseCount} {exerciseCount === 1 ? 'ejercicio' : 'ejercicios'}
        </span>
      </span>
      <Icon name="chevron-right" className="bv-row__chevron" />
    </Link>
  );
}
