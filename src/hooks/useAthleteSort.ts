import { useCallback, useState } from 'react';
import { readPref, writePref } from '../app/storage';
import { type AthleteSort, parseAthleteSort } from '../domain/athletes';

/**
 * Orden de «Atletas», recordado en el dispositivo (ATL-A3, clave `bv-athletes-sort`).
 * Sin el prefijo de la cuenta: el cierre de sesión no lo borra.
 */
export function useAthleteSort(): [AthleteSort, (sort: AthleteSort) => void] {
  const [sort, setSort] = useState(() => parseAthleteSort(readPref('bv-athletes-sort')));
  const change = useCallback((next: AthleteSort) => {
    setSort(next);
    writePref('bv-athletes-sort', next);
  }, []);
  return [sort, change];
}
