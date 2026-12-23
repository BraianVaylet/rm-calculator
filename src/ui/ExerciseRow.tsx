import { Link } from 'react-router';
import { formatDate, formatNumber } from '../domain/format';
import type { ExerciseListItem } from '../domain/models';
import { Badge } from './Badge';
import { Icon } from './Icons';

type ExerciseRowProps = {
  item: ExerciseListItem;
  /** Tag «Nuevo» (USO-A11): el profe lo sumó y el atleta todavía no cargó su marca. */
  isNew?: boolean;
};

/** Ítem de la Home (EJE-A5): toda la fila es el link al detalle. */
export function ExerciseRow({ item, isNew = false }: ExerciseRowProps) {
  // EJE-A16: el modo actual decide qué marca se muestra; los registros no cambian.
  const mark = item.gimnastico
    ? item.currentReps && {
        value: item.currentReps.reps,
        date: item.currentReps.date,
        unit: ' reps',
      }
    : item.currentRm && { value: item.currentRm.rmKg, date: item.currentRm.date, unit: ' kg' };

  return (
    <Link className="bv-row" to={`/exercises/${encodeURIComponent(item.id)}`}>
      <span className="bv-row__main">
        <span className="bv-row__name">
          <span>{item.name}</span>
          {item.dolor && (
            <Icon
              name="zap"
              size={14}
              label="Genera dolor"
              className="bv-row__flag"
              data-tone="danger"
            />
          )}
          {item.observacion && (
            <Icon
              name="message-square"
              size={14}
              label="Tiene observación"
              className="bv-row__flag"
            />
          )}
        </span>
        {item.orphaned ? (
          // CAT-A14: el aviso reemplaza a la fecha; la marca sigue a la derecha.
          <span className="bv-row__meta">Eliminado por el profe</span>
        ) : (
          mark && (
            <span className="bv-row__meta">
              {item.gimnastico ? 'Marca del ' : 'RM del '}
              {formatDate(mark.date)}
            </span>
          )
        )}
        {/* EJE-A5: renglón fijo. Siempre hay al menos un tag, el de origen. */}
        <span className="bv-row__tags">
          {item.source === 'own' ? (
            <Badge icon={<Icon name="user" size={12} />}>Propio</Badge>
          ) : (
            <Badge>Box</Badge>
          )}
          {isNew && <Badge>Nuevo</Badge>}
        </span>
      </span>
      {mark ? (
        <span className="bv-row__value bv-num">
          {formatNumber(mark.value)}
          <span className="bv-row__unit">{mark.unit}</span>
        </span>
      ) : (
        <span className="bv-row__empty">{item.gimnastico ? 'Sin marca' : 'Sin RM'}</span>
      )}
      <Icon name="chevron-right" className="bv-row__chevron" />
    </Link>
  );
}
