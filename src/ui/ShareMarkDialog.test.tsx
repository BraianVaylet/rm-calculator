import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SharedMark } from '../domain/share';
import { ShareMarkDialog } from './ShareMarkDialog';

// Spec 019 (COM-A6, A8..A11). La imagen se prueba en lib/markImage.test.ts y en el E2E.
const { loadBoxLogo, renderMark } = vi.hoisted(() => ({
  loadBoxLogo: vi.fn(),
  renderMark: vi.fn(),
}));
vi.mock('../lib/markImage', () => ({ loadBoxLogo, renderMark }));

const FILE = new File(['x'], 'rm-snatch.png', { type: 'image/png' });
const MARK: SharedMark = { name: 'Snatch', gimnastico: false, value: 70, gain: 5, fresh: true };
const TEXT =
  '¡Nuevo RM! 70 kg en Snatch, 5 kg más que mi mejor marca. Gracias @dontquit.bahiablanca #DontQuit #NuevoRM #CrossFit';

type Device = { phone?: boolean; share?: () => Promise<void>; writeText?: () => Promise<void> };

function Harness({ mark }: { mark: SharedMark }) {
  const [shown, setShown] = useState<SharedMark | null>(mark);
  return <ShareMarkDialog mark={shown} onClose={() => setShown(null)} />;
}

/** Lo que el navegador hace, en orden. */
let calls: string[];

function open(mark: SharedMark = MARK, { phone = true, share, writeText }: Device = {}) {
  const user = userEvent.setup();
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: phone })),
  );
  Object.defineProperties(navigator, {
    canShare: { configurable: true, value: () => true },
    share: {
      configurable: true,
      value: vi.fn((data: ShareData) => {
        calls.push(`share:${Object.keys(data)}`);
        return share?.() ?? Promise.resolve();
      }),
    },
    clipboard: {
      configurable: true,
      value: {
        writeText: vi.fn((text: string) => {
          calls.push(`copy:${text}`);
          return writeText?.() ?? Promise.resolve();
        }),
      },
    },
  });
  render(<Harness mark={mark} />);
  return { user, dialog: screen.getByRole('dialog') };
}

const button = (name: string) => screen.getByRole('button', { name });

beforeEach(() => {
  calls = [];
  renderMark.mockReset().mockResolvedValue(FILE);
  loadBoxLogo.mockReset().mockResolvedValue(undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of ['canShare', 'share', 'clipboard']) Reflect.deleteProperty(navigator, key);
});

describe('ShareMarkDialog (spec 019)', () => {
  it('cerrado ya pide el logo del box, y si no llega no molesta (COM-A12)', async () => {
    loadBoxLogo.mockRejectedValue(new Error('sin red'));
    render(<ShareMarkDialog mark={null} onClose={() => {}} />);
    await act(async () => {});
    expect(loadBoxLogo).toHaveBeenCalledOnce();
    expect(renderMark).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('COM-A6: muestra la imagen, el texto y las dos acciones, y se cierra', async () => {
    const { user, dialog } = open();
    expect(dialog).toHaveAccessibleName('Compartir mi RM');
    const image = within(dialog).getByRole('img', { name: 'Nuevo RM: Snatch, 70 kg' });
    expect(renderMark).toHaveBeenCalledExactlyOnceWith(image, MARK);
    // Los colores de la imagen son los del tema oscuro, con cualquier tema elegido (COM-A7).
    expect(image).toHaveAttribute('data-theme', 'dark');
    expect(within(dialog).getByText(TEXT)).toBeInTheDocument();
    await act(async () => {});
    expect(button('Compartir')).not.toHaveAttribute('aria-disabled');
    expect(button('Copiar texto')).toBeInTheDocument();
    await user.click(button('Cerrar'));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('COM-A6: en gimnástico habla de marca', () => {
    const { dialog } = open({ ...MARK, gimnastico: true, value: 12, fresh: false });
    expect(dialog).toHaveAccessibleName('Compartir mi marca');
    expect(within(dialog).getByRole('img', { name: 'Mi marca: Snatch, 12 reps' })).toBeVisible();
  });

  it('COM-A9: en el celular copia el texto y abre el menú solo con la imagen', async () => {
    const { user, dialog } = open();
    expect(dialog).toHaveTextContent(
      'Elegí Instagram o Facebook en el menú que se abre. El texto se copia solo: pegalo en tu publicación.',
    );
    expect(dialog).toHaveTextContent(
      'Para etiquetar al box en una historia, escribí @dontquit.bahiablanca y elegí la cuenta.',
    );
    await act(async () => {});
    await user.click(button('Compartir'));
    expect(calls).toEqual([`copy:${TEXT}`, 'share:files']);
    expect(await screen.findByText('Copiado')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('COM-A9: mientras se arma la imagen, «Compartir» espera', async () => {
    let finish: (file: File) => void = () => {};
    renderMark.mockReturnValue(new Promise<File>((resolve) => (finish = resolve)));
    const { user } = open();
    expect(button('Compartir')).toHaveAttribute('aria-disabled', 'true');
    await user.click(button('Compartir'));
    expect(calls).toEqual([]);
    await act(async () => finish(FILE));
    expect(button('Compartir')).not.toHaveAttribute('aria-disabled');
  });

  it('COM-A9: cerrar el menú sin compartir no es un error', async () => {
    const { user } = open(MARK, {
      share: () => Promise.reject(new DOMException('cerrado', 'AbortError')),
    });
    await act(async () => {});
    await user.click(button('Compartir'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(button('Compartir')).toBeInTheDocument();
  });

  it('COM-A9: si el menú no se pudo abrir, lo dice y ofrece descargar', async () => {
    const { user } = open(MARK, {
      share: () => Promise.reject(new DOMException('no', 'NotAllowedError')),
    });
    await act(async () => {});
    await user.click(button('Compartir'));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos abrir el menú de compartir. Descargá la imagen y subila vos.',
    );
    expect(button('Descargar')).toBeInTheDocument();
  });

  it('COM-A11: sin permiso para copiar se comparte igual, y lo avisa', async () => {
    const { user } = open(MARK, { writeText: () => Promise.reject(new Error('no')) });
    await act(async () => {});
    await user.click(button('Compartir'));
    expect(calls.at(-1)).toBe('share:files');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos copiar el texto. Mantenelo apretado para seleccionarlo.',
    );
  });

  it('COM-A10: en una compu baja la imagen', async () => {
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    URL.createObjectURL = vi.fn(() => 'blob:rm');
    URL.revokeObjectURL = vi.fn();
    const { user, dialog } = open(MARK, { phone: false });
    expect(dialog).toHaveTextContent(
      'Descargá la imagen y subila a Instagram o Facebook con este texto.',
    );
    await act(async () => {});
    await user.click(button('Descargar'));
    expect(click).toHaveBeenCalledOnce();
    expect(calls).toEqual([]);
    click.mockRestore();
  });

  it('COM-A11: «Copiar texto» lo confirma', async () => {
    const { user } = open();
    await user.click(button('Copiar texto'));
    expect(calls).toEqual([`copy:${TEXT}`]);
    expect(await screen.findByRole('button', { name: 'Copiado' })).toBeInTheDocument();
  });

  it('COM-A11: si no se pudo armar la imagen lo dice y se reintenta', async () => {
    renderMark.mockRejectedValueOnce(new Error('sin memoria'));
    const { user } = open();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'No pudimos armar la imagen. Probá de nuevo.',
    );
    expect(screen.queryByRole('button', { name: 'Compartir' })).toBeNull();
    await user.click(button('Reintentar'));
    expect(screen.queryByRole('alert')).toBeNull();
    expect(button('Compartir')).not.toHaveAttribute('aria-disabled');
    expect(renderMark).toHaveBeenCalledTimes(2);
  });
});
