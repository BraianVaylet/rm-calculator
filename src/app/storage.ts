// Preferencias del dispositivo (spec 007 tech §1). Todo acceso va en try/catch:
// sin almacenamiento (modo privado estricto, cuota) se sigue en memoria.

export type PrefKey =
  | 'bv-theme'
  | 'bv-accent'
  | 'bv-round'
  | 'bv-sort'
  | 'bv-athletes-sort'
  | 'bv-install-never';

export function readPref(key: PrefKey): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writePref(key: PrefKey, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Se pierde la preferencia entre visitas, no la funcionalidad.
  }
}
