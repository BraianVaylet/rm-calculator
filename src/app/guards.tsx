import { Navigate, Outlet, useLocation } from 'react-router';
import { FullScreenSpinner } from '../ui/Spinner';
import { useSession } from './session';

const AUTH_PATHS = ['/login', '/register', '/recover'];

/**
 * Destino recordado en `location.state.from`, solo si es una ruta interna:
 * nada de URLs absolutas ni `//host` (open redirect) ni volver a una pantalla
 * de auth (bucle).
 */
export function safeRedirect(state: unknown): string {
  const from = (state as { from?: unknown } | null | undefined)?.from;
  if (typeof from !== 'string' || !from.startsWith('/')) return '/';
  if (from.startsWith('//') || from.startsWith('/\\')) return '/';
  const pathname = from.split(/[?#]/)[0] ?? '';
  if (AUTH_PATHS.includes(pathname)) return '/';
  return from;
}

/** Rutas con sesión (FUN-A3, A4). */
export function RequireAuth() {
  const session = useSession();
  const location = useLocation();
  if (session.status === 'loading') return <FullScreenSpinner />;
  if (session.status === 'signedOut') {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={{ from }} />;
  }
  return <Outlet />;
}

/** Login, registro y recuperación: con sesión vuelven al destino (FUN-A3, A5). */
export function RequireGuest() {
  const session = useSession();
  const location = useLocation();
  if (session.status === 'loading') return <FullScreenSpinner />;
  if (session.status === 'signedIn') return <Navigate to={safeRedirect(location.state)} replace />;
  return <Outlet />;
}
