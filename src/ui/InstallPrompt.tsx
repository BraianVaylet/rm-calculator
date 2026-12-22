import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { readPref, writePref } from '../app/storage';
import {
  type InstallPromptStore,
  installPrompt,
  installState,
  isIos,
  isStandaloneDisplay,
  supportsInstallPrompt,
} from '../lib/pwaInstall';
import { Button } from './Button';
import { ChromeInstallSteps } from './ChromeInstallSteps';
import { Check } from './Field';
import { IosInstallSteps } from './IosInstallSteps';
import { Modal } from './Modal';

/** Si el aviso ya salió en este ingreso (INS-A2: una vez por carga de la app). */
export type InstallPromptSession = { shown: boolean };

// Una por carga de la página: sobrevive a salir y volver a entrar sin recargar.
const appSession: InstallPromptSession = { shown: false };

type InstallPromptProps = {
  store?: InstallPromptStore;
  standalone?: boolean;
  ios?: boolean;
  /** El navegador implementa el ofrecimiento de instalación (INS-A1). */
  installable?: boolean;
  /** Dirección de la app para los pasos de Chrome (INS-A5). */
  host?: string;
  session?: InstallPromptSession;
};

// Spec 013 (enmienda APA-A12): al entrar con sesión, ofrecer instalar si no está
// instalada y hay algo que ofrecer. El botón del header (InstallButton) sigue aparte.
export function InstallPrompt({
  store = installPrompt,
  standalone = isStandaloneDisplay(),
  ios = isIos(),
  installable = supportsInstallPrompt(),
  host = window.location.host,
  session = appSession,
}: InstallPromptProps) {
  const prompt = useSyncExternalStore(store.subscribe, store.get);
  const state = installState({ standalone, hasPrompt: prompt !== null, ios, installable });
  const offerable =
    state === 'can-install' || state === 'instructions' || state === 'open-in-chrome';
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'offer' | 'steps'>('offer');
  const [never, setNever] = useState(false);
  const messageId = useId();
  const noteId = useId();
  const doneRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!offerable || session.shown) return;
    // INS-A3: preferencia del dispositivo, fuera de `rmdq:v2:`: sobrevive al cierre de sesión.
    if (readPref('bv-install-never') === '1') return;
    session.shown = true;
    setOpen(true);
  }, [offerable, session]);

  // «Instalar» desaparece al pasar a los pasos: el foco no puede quedar en <body>.
  useEffect(() => {
    if (view === 'steps') doneRef.current?.focus();
  }, [view]);

  // Todas las salidas pasan por acá (INS-A7): la casilla se guarda con cualquiera.
  function close() {
    if (never) writePref('bv-install-never', '1');
    setOpen(false);
  }

  async function install() {
    if (!prompt) {
      setView('steps');
      return;
    }
    close();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } finally {
      // El mismo evento no se puede volver a usar; el botón del header se oculta.
      store.clear();
    }
  }

  const steps = view === 'steps';
  const title = !steps
    ? 'Instalá la app'
    : state === 'instructions'
      ? 'Instalar en tu iPhone'
      : 'Abrila en Chrome';
  const descriptionId = !steps ? messageId : state === 'open-in-chrome' ? noteId : undefined;

  return (
    <Modal
      open={open && offerable}
      title={title}
      onClose={close}
      {...(descriptionId ? { descriptionId } : {})}
    >
      {steps ? (
        <>
          {state === 'instructions' ? (
            <IosInstallSteps />
          ) : (
            <ChromeInstallSteps host={host} noteId={noteId} />
          )}
          <div className="bv-modal__actions">
            <Button ref={doneRef} variant="primary" full onClick={close}>
              Listo
            </Button>
          </div>
        </>
      ) : (
        <>
          <p className="bv-modal__text" id={messageId}>
            Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el
            peso aunque en el box no haya conexión.
          </p>
          <Check
            title="No volver a preguntar"
            checked={never}
            onChange={(event) => setNever(event.target.checked)}
          />
          <div className="bv-modal__actions">
            <Button full data-autofocus onClick={close}>
              Cancelar
            </Button>
            <Button variant="primary" full onClick={() => void install()}>
              Instalar
            </Button>
          </div>
        </>
      )}
    </Modal>
  );
}
