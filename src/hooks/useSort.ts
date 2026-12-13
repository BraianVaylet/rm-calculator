import { useCallback, useState } from 'react';
import { readPref, writePref } from '../app/storage';
import { parseSortOption, type SortOption } from '../domain/exercises';

/** Orden de la Home, recordado en el dispositivo (EJE-A24, clave `bv-sort`). */
export function useSort(): [SortOption, (sort: SortOption) => void] {
  const [sort, setSort] = useState(() => parseSortOption(readPref('bv-sort')));
  const change = useCallback((next: SortOption) => {
    setSort(next);
    writePref('bv-sort', next);
  }, []);
  return [sort, change];
}
