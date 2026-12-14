// Pasos de APA-A8 para instalar en iPhone/iPad. Los usan el botón del header
// (APA-A7) y el aviso al entrar (APA-A12).
export function IosInstallSteps() {
  return (
    <>
      <ol className="bv-install-steps">
        <li>
          Tocá <strong>Compartir</strong> en la barra de Safari.
        </li>
        <li>
          Elegí <strong>Agregar a pantalla de inicio</strong>.
        </li>
        <li>
          Confirmá con <strong>Agregar</strong>.
        </li>
      </ol>
      <p className="bv-modal__text">
        En iPhone la instalación es manual: no hay un botón automático como en Android.
      </p>
    </>
  );
}
