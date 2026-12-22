import { Navigate, Outlet, useLocation } from 'react-router';
import { AccessRecheckContext, useAccess } from '../hooks/useAccess';
import { AccessCode } from '../pages/AccessCode';
import { Splash } from '../ui/Splash';
import { type SessionUser, useSession } from './session';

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

/** Rutas con sesión (FUN-A3, A4). Cerrarla a propósito no recuerda el destino (USO-A15). */
export function RequireAuth() {
  const session = useSession();
  const location = useLocation();
  if (session.status === 'loading') return <Splash />;
  if (session.status === 'signedOut') {
    const from = location.pathname + location.search + location.hash;
    return <Navigate to="/login" replace state={session.onPurpose ? null : { from }} />;
  }
  return <Outlet />;
}

/**
 * Código de acceso del box (spec 016), dentro de `RequireAuth`. Sin el vigente, su pantalla
 * reemplaza a la que se iba a abrir y la dirección no cambia (ACC-A2).
 */
export function RequireAccess() {
  const session = useSession();
  if (session.status !== 'signedIn') return null;
  // Con otra cuenta se empieza de cero.
  return <AccessGate key={session.user.uid} user={session.user} />;
}

function AccessGate({ user }: { user: SessionUser }) {
  const { access, redeem, recheck } = useAccess(user);
  if (access.state === 'checking') return <Splash />;
  if (access.state === 'required') {
    return <AccessCode user={user} message={access.message} onRedeem={redeem} />;
  }
  return (
    <AccessRecheckContext value={recheck}>
      <Outlet />
    </AccessRecheckContext>
  );
}

/** Login, registro y recuperación: con sesión vuelven al destino (FUN-A3, A5). */
export function RequireGuest() {
  const session = useSession();
  const location = useLocation();
  if (session.status === 'loading') return <Splash />;
  if (session.status === 'signedIn') return <Navigate to={safeRedirect(location.state)} replace />;
  return <Outlet />;
}
