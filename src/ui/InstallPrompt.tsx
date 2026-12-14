import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { readPref, writePref } from '../app/storage';
import {
  type InstallPromptStore,
  installPrompt,
  installState,
  isInstallSnoozed,
  isIos,
  isStandaloneDisplay,
} from '../lib/pwaInstall';
import { Button } from './Button';
import { IosInstallSteps } from './IosInstallSteps';
import { Modal } from './Modal';

/** Si el aviso ya salió en esta carga de la app (APA-A12: una vez por sesión). */
export type InstallPromptSession = { shown: boolean };

// Una por carga de la página: sobrevive a salir y volver a entrar sin recargar.
const appSession: InstallPromptSession = { shown: false };

type InstallPromptProps = {
  store?: InstallPromptStore;
  standalone?: boolean;
  ios?: boolean;
  now?: () => number;
  session?: InstallPromptSession;
};

// APA-A12 (007 tech §5.2): al entrar con sesión, ofrecer instalar si se puede
// y no se silenció. El botón del header (InstallButton) sigue por su lado.
export function InstallPrompt({
  store = installPrompt,
  standalone = isStandaloneDisplay(),
  ios = isIos(),
  now = Date.now,
  session = appSession,
}: InstallPromptProps) {
  const prompt = useSyncExternalStore(store.subscribe, store.get);
  const state = installState({ standalone, hasPrompt: prompt !== null, ios });
  const offerable = state === 'can-install' || state === 'instructions';
  const [open, setOpen] = useState(false);
  const messageId = useId();

  // Al montar y cada vez que cambia lo que se puede ofrecer (un prompt que
  // llega tarde abre el aviso en ese momento, una sola vez).
  useEffect(() => {
    if (!offerable || session.shown) return;
    if (isInstallSnoozed(readPref('bv-install-dismissed'), now())) return;
    session.shown = true;
    setOpen(true);
  }, [offerable, session, now]);

  function dismiss() {
    writePref('bv-install-dismissed', String(now()));
    setOpen(false);
  }

  async function install() {
    if (!prompt) return;
    dismiss();
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } finally {
      // El mismo evento no se puede volver a usar; el botón del header se oculta.
      store.clear();
    }
  }

  return (
    // Si el prompt desaparece con el aviso abierto (se instaló por otro lado),
    // ya no hay nada que ofrecer: se cierra sin silenciar.
    <Modal
      open={open && offerable}
      title="Instalá la app"
      onClose={dismiss}
      descriptionId={messageId}
    >
      <p className="bv-modal__text" id={messageId}>
        Se agrega al celular como una app más y funciona sin señal: abrís el ejercicio y ves el peso
        aunque en el box no haya conexión.
      </p>
      {state === 'instructions' && <IosInstallSteps />}
      <div className="bv-modal__actions">
        <Button full data-autofocus onClick={dismiss}>
          Ahora no
        </Button>
        {state === 'can-install' && (
          <Button variant="primary" full onClick={() => void install()}>
            Instalar
          </Button>
        )}
      </div>
    </Modal>
  );
}
