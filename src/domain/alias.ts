import { LIMITS } from './limits';

// 001 tech §4: alias derivado del perfil de Google (o del email).
const FALLBACK_ALIAS = 'Atleta';
const NOT_ALLOWED = /[^\p{L}\p{N} ._-]/gu;

function clean(value: string): string {
  return value.normalize('NFC').replace(NOT_ALLOWED, '').replace(/\s+/g, ' ').trim();
}

/** Recorta a `max` unidades UTF-16 sin dejar medio par sustituto colgando. */
function truncate(value: string, max: number): string {
  const cut = value.slice(0, max);
  const last = cut.charCodeAt(cut.length - 1);
  return last >= 0xd800 && last <= 0xdbff ? cut.slice(0, -1) : cut;
}

export function aliasFromProfile(displayName: string | null, email: string | null): string {
  const fromName = clean(displayName ?? '');
  const source = fromName || clean(email?.split('@')[0] ?? '');
  const alias = truncate(source, LIMITS.alias.max).trim();
  return alias.length >= LIMITS.alias.min ? alias : FALLBACK_ALIAS;
}
