import { Outlet } from 'react-router';
import { usePendingWrites } from '../hooks/usePendingWrites';
import { InstallPrompt } from '../ui/InstallPrompt';
import { ScreenNotices } from '../ui/Screen';
import { SyncErrorBanner } from '../ui/SyncErrorBanner';
import { SyncStatus } from '../ui/SyncStatus';

// Lo común a las rutas con sesión. El encabezado y la columna los pone cada pantalla con
// `Screen` (USO-A14); acá vive el estado de sincronización de spec 006 (OFF-A4, OFF-A5),
// que `Screen` muestra arriba del contenido: el rechazo primero porque pide acción; el
// aviso de pendientes es informativo.
// Al entrar, el aviso para instalar la app (APA-A12, spec 013), una vez por ingreso.
export function AppLayout() {
  const { count, error, dismissError } = usePendingWrites();
  return (
    <ScreenNotices
      value={
        <>
          <SyncErrorBanner error={error} onDismiss={dismissError} />
          <SyncStatus count={count} />
        </>
      }
    >
      <Outlet />
      <InstallPrompt />
    </ScreenNotices>
  );
}
