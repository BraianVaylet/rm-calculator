// INS-A5: pasos para un navegador que no permite instalar apps (Firefox, Safari de la
// compu, el navegador de Instagram): abrirla en Chrome, donde sale el aviso nativo.
// La nota va debajo de la lista, como en IosInstallSteps: el margen lo da la lista.
export function ChromeInstallSteps({ host, noteId }: { host: string; noteId?: string }) {
  return (
    <>
      <ol className="bv-install-steps">
        <li>
          Abrí <strong>Chrome</strong>.
        </li>
        <li>
          Entrá a <strong>{host}</strong>.
        </li>
        <li>
          Tocá <strong>Instalar</strong> en el aviso que aparece.
        </li>
      </ol>
      <p className="bv-modal__text" id={noteId}>
        Este navegador no permite instalar apps.
      </p>
    </>
  );
}
