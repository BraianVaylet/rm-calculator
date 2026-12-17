import { Outlet } from 'react-router';
import { usePendingWrites } from '../hooks/usePendingWrites';
import { AppHeader } from '../ui/AppHeader';
import { InstallButton } from '../ui/InstallButton';
import { InstallPrompt } from '../ui/InstallPrompt';
import { SyncErrorBanner } from '../ui/SyncErrorBanner';
import { SyncStatus } from '../ui/SyncStatus';

// Shell de las rutas con sesión: header sticky y la columna de 448 px. Arriba
// del contenido, el estado de sincronización de spec 006 (OFF-A4, OFF-A5): el
// rechazo primero porque pide acción; el aviso de pendientes es informativo.
// Al entrar, el aviso para instalar la app (APA-A12, spec 013), una vez por ingreso.
export function AppLayout() {
  const { count, error, dismissError } = usePendingWrites();
  return (
    <>
      <AppHeader install={<InstallButton />} />
      <main className="bv-main">
        <SyncErrorBanner error={error} onDismiss={dismissError} />
        <SyncStatus count={count} />
        <Outlet />
      </main>
      <InstallPrompt />
    </>
  );
}
