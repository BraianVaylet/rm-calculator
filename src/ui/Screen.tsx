import { createContext, type ReactNode, useContext } from 'react';
import { BoxFooter } from './BoxLogo';

/**
 * Avisos de sincronización de AppLayout. Van por contexto porque el encabezado es de cada
 * pantalla y los avisos van debajo, pero su estado tiene que sobrevivir al cambiar de una a
 * otra (OFF-A5). Sin AppLayout (tests de una pantalla) no hay avisos.
 */
const NoticesContext = createContext<ReactNode>(null);
export const ScreenNotices = NoticesContext.Provider;

type ScreenProps = {
  /** `AppHeader` en el inicio, `PageHeader` en el resto (USO-A13, A14). */
  header: ReactNode;
  /** `false` en la pantalla que ya muestra el logo del box en su contenido (APA-A14). */
  boxLogo?: boolean;
  children: ReactNode;
};

/** Pantalla con sesión: su encabezado fijo y la columna de 448 px. */
export function Screen({ header, boxLogo = true, children }: ScreenProps) {
  const notices = useContext(NoticesContext);
  return (
    <>
      {header}
      <main className="bv-main">
        {notices}
        <div className="bv-stack">{children}</div>
        {boxLogo && <BoxFooter />}
      </main>
    </>
  );
}
