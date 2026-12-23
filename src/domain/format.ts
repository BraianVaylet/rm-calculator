// Localización de 000 FUN-A7 y design-system/README.md: coma decimal,
// hasta 2 decimales, fechas dd/mm/aaaa y "hoy" en fecha local.

const numberFormat = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });

/** Acepta coma o punto decimal. Vacío o no numérico → `null`. */
export function parseDecimal(input: string): number | null {
  const text = input.trim();
  if (text === '') return null;
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

/** Entero estricto: solo dígitos, sin signo, coma ni exponente. */
export function parseInteger(text: string): number | null {
  const trimmed = text.trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null;
}

export function formatNumber(value: number): string {
  return numberFormat.format(value);
}

/** Diferencia con signo: «+2,5 kg», «−5 kg» o «igual» (USO-A7, A9). Espacio duro: no se corta. */
export function formatChange(change: number, unit: 'kg' | 'reps'): string {
  if (change === 0) return 'igual';
  return `${change > 0 ? '+' : '−'}${formatNumber(Math.abs(change))}\u00a0${unit}`;
}

/** `YYYY-MM-DD` → `dd/mm/aaaa`, por texto: nunca pasa por `Date` ni por zonas horarias. */
export function formatDate(isoDate: string): string {
  const [year, month, day] = isoDate.split('-');
  return `${day}/${month}/${year}`;
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local del dispositivo como `YYYY-MM-DD`. Nunca derivada de UTC. */
export function todayLocal(now: Date = new Date()): string {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Si el instante cae en la fecha local de `now`: no son 24 horas, es el mismo día (ATL-A7). */
export function isToday(timestamp: number, now: Date = new Date()): boolean {
  return todayLocal(new Date(timestamp)) === todayLocal(now);
}

/** «hoy», «ayer» o «hace {n} días», por fecha local y no por horas (ACC-A10). */
export function formatDaysAgo(timestamp: number, now: Date = new Date()): string {
  const day = (date: Date) => Date.parse(todayLocal(date));
  const days = (day(now) - day(new Date(timestamp))) / 86_400_000;
  if (days <= 0) return 'hoy';
  return days === 1 ? 'ayer' : `hace ${days} días`;
}

/** Instante → `dd/mm/aaaa a las hh:mm`, en hora local (ATL-A7). */
export function formatDateTime(timestamp: number): string {
  const date = new Date(timestamp);
  return `${formatDate(todayLocal(date))} a las ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
