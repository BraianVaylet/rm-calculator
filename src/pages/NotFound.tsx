import { BoxFooter } from '../ui/BoxLogo';
import { ButtonLink } from '../ui/ButtonLink';

// FUN-A6 y design-system/01-paginas.md «No encontrada». Textos literales.
export function NotFound() {
  return (
    <main className="bv-auth bv-notfound">
      <p className="display-xl bv-notfound__code">404</p>
      <h1 className="title-md bv-notfound__title">Esta página no existe</h1>
      <p className="bv-notfound__text">Capaz el link está mal escrito o la página se movió.</p>
      <ButtonLink to="/" variant="secondary">
        Ir al inicio
      </ButtonLink>
      <BoxFooter />
    </main>
  );
}
