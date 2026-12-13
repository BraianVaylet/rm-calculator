// Cabeceras de Firebase Hosting (INF-5): las leen el test de firebase.json y `vite preview`,
// para que la E2E corra bajo la misma CSP que producción.

export type HostingConfig = {
  headers?: { source: string; headers: { key: string; value: string }[] }[];
  rewrites?: { source: string; destination: string }[];
};

export type HeaderMap = Record<string, string>;

/** Cabeceras declaradas para un `source` exacto de `hosting.headers`. */
export function headersFor(config: HostingConfig, source: string): HeaderMap {
  const rule = config.headers?.find((entry) => entry.source === source);
  return Object.fromEntries((rule?.headers ?? []).map(({ key, value }) => [key, value]));
}

/** Las que valen para toda respuesta (`source: "**"`). */
export function globalHeaders(config: HostingConfig): HeaderMap {
  return headersFor(config, '**');
}

/** `"a x; b y z"` → `{ a: ['x'], b: ['y', 'z'] }`. */
export function parseCsp(value: string): Record<string, string[]> {
  const directives = value
    .split(';')
    .map((part) => part.trim().split(/\s+/))
    .filter(
      (tokens): tokens is [string, ...string[]] => tokens[0] !== undefined && tokens[0] !== '',
    );
  return Object.fromEntries(directives.map(([name, ...sources]) => [name, sources]));
}

function formatCsp(directives: Record<string, string[]>): string {
  return Object.entries(directives)
    .map(([name, sources]) => [name, ...sources].join(' '))
    .join('; ');
}

/**
 * Copia de las cabeceras con los emuladores (solo en local) en `connect-src` y `frame-src`.
 * El frame es el iframe del emulador de Auth: en producción es el de `authDomain`, que
 * entra por `'self'`.
 */
export function withEmulatorOrigins(headers: HeaderMap, origins: readonly string[]): HeaderMap {
  const csp = headers['Content-Security-Policy'];
  if (csp === undefined) return { ...headers };
  const directives = parseCsp(csp);
  for (const name of ['connect-src', 'frame-src']) {
    directives[name] = [...(directives[name] ?? []), ...origins];
  }
  return { ...headers, 'Content-Security-Policy': formatCsp(directives) };
}
