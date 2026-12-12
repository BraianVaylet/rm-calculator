import { Outlet } from 'react-router';
import { AppHeader } from '../ui/AppHeader';

// Shell de las rutas con sesión: header sticky y la columna de 448 px.
export function AppLayout() {
  return (
    <>
      <AppHeader />
      <main className="bv-main">
        <Outlet />
      </main>
    </>
  );
}
