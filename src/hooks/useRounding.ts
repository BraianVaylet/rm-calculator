import { useCallback, useState } from 'react';
import { readPref, writePref } from '../app/storage';
import { parseRoundOption, type RoundOption } from '../domain/calculator';

/** Redondeo de la calculadora, recordado en el dispositivo (CAL-A5, clave `bv-round`). */
export function useRounding(): [RoundOption, (round: RoundOption) => void] {
  const [round, setRound] = useState(() => parseRoundOption(readPref('bv-round')));
  const change = useCallback((next: RoundOption) => {
    setRound(next);
    writePref('bv-round', next);
  }, []);
  return [round, change];
}
