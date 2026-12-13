import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { createInstallPromptStore } from '../lib/pwaInstall';
import { InstallButton } from './InstallButton';

// APA-A7..A9 con un store sobre un EventTarget propio y la detección inyectada.
function setup({ standalone = false, ios = false } = {}) {
  const target = new EventTarget() as Window;
  const store = createInstallPromptStore(target);
  render(<InstallButton store={store} standalone={standalone} ios={ios} />);
  return { target, store };
}

function firePrompt(target: Window, outcome: 'accepted' | 'dismissed' = 'accepted') {
  let choose!: () => void;
  const choice = new Promise<{ outcome: 'accepted' | 'dismissed' }>((resolve) => {
    choose = () => resolve({ outcome });
  });
  const event = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: vi.fn(async () => {}),
    userChoice: choice,
  });
  act(() => {
    target.dispatchEvent(event);
  });
  return { event, choose };
}

const button = () => screen.queryByRole('button', { name: 'Instalar app' });

describe('InstallButton (APA-A7)', () => {
  it('sin prompt ni iOS no aparece; con prompt, sí', () => {
    const { target } = setup();
    expect(button()).toBeNull();
    firePrompt(target);
    expect(button()).toBeInTheDocument();
  });

  it.each(['accepted', 'dismissed'] as const)(
    'abre el diálogo nativo y tras %s se oculta',
    async (outcome) => {
      const { target, store } = setup();
      const { event, choose } = firePrompt(target, outcome);
      await userEvent.click(button() as HTMLElement);
      expect(event.prompt).toHaveBeenCalledTimes(1);
      expect(button()).toBeInTheDocument();
      await act(async () => choose());
      expect(button()).toBeNull();
      expect(store.get()).toBeNull();
    },
  );
});

describe('InstallButton en iPhone (APA-A8)', () => {
  it('abre la ayuda con los pasos y la nota literales', async () => {
    setup({ ios: true });
    await userEvent.click(button() as HTMLElement);
    const dialog = screen.getByRole('dialog', { name: 'Instalar en tu iPhone' });
    const steps = within(dialog).getAllByRole('listitem');
    expect(steps.map((step) => step.textContent)).toEqual([
      'Tocá Compartir en la barra de Safari.',
      'Elegí Agregar a pantalla de inicio.',
      'Confirmá con Agregar.',
    ]);
    expect(within(steps[0] as HTMLElement).getByText('Compartir').tagName).toBe('STRONG');
    expect(
      within(dialog).getByText(
        'En iPhone la instalación es manual: no hay un botón automático como en Android.',
      ),
    ).toBeInTheDocument();
    expect(within(dialog).getByRole('list').tagName).toBe('OL');
  });
});

describe('InstallButton instalada (APA-A9)', () => {
  it('no aparece aunque haya prompt o sea iOS', () => {
    const { target } = setup({ standalone: true, ios: true });
    firePrompt(target);
    expect(button()).toBeNull();
  });
});
