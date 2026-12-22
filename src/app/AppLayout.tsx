import { useCallback, useState } from 'react';
import { type GetScrollRestorationKeyFunction, Outlet, ScrollRestoration } from 'react-router';
import { usePendingWrites } from '../hooks/usePendingWrites';
import { InstallPrompt } from '../ui/InstallPrompt';
import { ScreenNotices } from '../ui/Screen';
import { SyncErrorBanner } from '../ui/SyncErrorBanner';
import { SyncStatus } from '../ui/SyncStatus';
import { HomeSearchProvider } from './homeSearch';

// Lo común a las rutas con sesión. El encabezado y la columna los pone cada pantalla con
// `Screen` (USO-A14); acá vive el estado de sincronización de spec 006 (OFF-A4, OFF-A5),
// que `Screen` muestra arriba del contenido: el rechazo primero porque pide acción; el
// aviso de pendientes es informativo.
// La búsqueda y la posición del inicio duran lo mismo: hasta cerrar la app o la sesión, que
// desmontan este layout (USO-A17).
// Al entrar, el aviso para instalar la app (APA-A12, spec 013), una vez por ingreso.
export function AppLayout() {
  const { count, error, dismissError } = usePendingWrites();
  const [homeKey] = useState(() => `inicio:${Date.now()}`);
  // Volver al inicio con «‹» es una entrada nueva del historial: su posición se guarda por
  // pantalla. Las demás, por entrada: abren arriba y el atrás del celular las restaura.
  const scrollKey = useCallback<GetScrollRestorationKeyFunction>(
    ({ pathname, key }) => (pathname === '/' ? homeKey : key),
    [homeKey],
  );
  return (
    <ScreenNotices
      value={
        <>
          <SyncErrorBanner error={error} onDismiss={dismissError} />
          <SyncStatus count={count} />
        </>
      }
    >
      <HomeSearchProvider>
        <Outlet />
      </HomeSearchProvider>
      <ScrollRestoration getKey={scrollKey} />
      <InstallPrompt />
    </ScreenNotices>
  );
}
