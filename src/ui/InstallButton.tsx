import { useState, useSyncExternalStore } from 'react';
import {
  type InstallPromptStore,
  installPrompt,
  isIos,
  isStandaloneDisplay,
} from '../lib/pwaInstall';
import { IconButton } from './IconButton';
import { Icon } from './Icons';
import { IosInstallSteps } from './IosInstallSteps';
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
        <IosInstallSteps />
      </Modal>
    </>
  );
}
