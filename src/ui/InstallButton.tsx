import { useState, useSyncExternalStore } from 'react';
import {
  type InstallPromptStore,
  installPrompt,
  isIos,
  isStandaloneDisplay,
} from '../lib/pwaInstall';
import { IconButton } from './IconButton';
import { Icon } from './Icons';
import { Modal } from './Modal';

type InstallButtonProps = {
  store?: InstallPromptStore;
  standalone?: boolean;
  ios?: boolean;
};

// APA-A7..A9: visible ⇔ no instalada y (hay prompt o es iOS). 007 tech §5.
export function InstallButton({
  store = installPrompt,
  standalone = isStandaloneDisplay(),
  ios = isIos(),
}: InstallButtonProps) {
  const prompt = useSyncExternalStore(store.subscribe, store.get);
  const [helpOpen, setHelpOpen] = useState(false);

  if (standalone || (!prompt && !ios)) return null;

  async function handleClick() {
    if (!prompt) {
      setHelpOpen(true);
      return;
    }
    try {
      await prompt.prompt();
      await prompt.userChoice;
    } finally {
      // Instalada, descartada o fallida, el mismo evento no se puede volver a usar.
      store.clear();
    }
  }

  return (
    <>
      <IconButton label="Instalar app" onClick={() => void handleClick()}>
        <Icon name="download" />
      </IconButton>
      <Modal open={helpOpen} title="Instalar en tu iPhone" onClose={() => setHelpOpen(false)}>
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
      </Modal>
    </>
  );
}
