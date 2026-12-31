import { afterEach, describe, expect, it, vi } from 'vitest';
import { canShareImages, copyText, downloadFile, shareFile } from './share';

// Spec 019 (COM-A9..A11): qué ofrece cada dispositivo y qué pasa cuando no se completa.

const file = new File(['x'], 'rm-snatch.png', { type: 'image/png' });

function device({ touch, files }: { touch: boolean; files: boolean | undefined }) {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({ matches: query === '(pointer: coarse)' && touch })),
  );
  vi.stubGlobal('navigator', {
    ...(files !== undefined && { canShare: vi.fn(() => files), share: vi.fn() }),
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('canShareImages (COM-A9, A10)', () => {
  it.each([
    ['un celular que comparte archivos', { touch: true, files: true }, true],
    ['una compu, aunque pueda', { touch: false, files: true }, false],
    ['un celular que no comparte archivos', { touch: true, files: false }, false],
    ['un navegador sin la función', { touch: true, files: undefined }, false],
  ])('%s → %s', (_case, options, expected) => {
    device(options);
    expect(canShareImages()).toBe(expected);
  });

  it('sin matchMedia (webview viejo) no rompe: false', () => {
    vi.stubGlobal('matchMedia', undefined);
    expect(canShareImages()).toBe(false);
  });
});

describe('shareFile (COM-A9)', () => {
  const stubShare = (share: () => Promise<void>) => {
    const spy = vi.fn(share);
    vi.stubGlobal('navigator', { share: spy });
    return spy;
  };

  it('manda solo el archivo: con texto al lado, algunas apps ignoran la imagen', async () => {
    const share = stubShare(async () => {});
    expect(await shareFile(file)).toBe(true);
    expect(share).toHaveBeenCalledExactlyOnceWith({ files: [file] });
  });

  it('cerrar el menú sin elegir no es un error', async () => {
    stubShare(() => Promise.reject(new DOMException('cerrado', 'AbortError')));
    expect(await shareFile(file)).toBe(true);
  });

  it('si el sistema no lo dejó abrir, avisa que falló', async () => {
    stubShare(() => Promise.reject(new DOMException('no', 'NotAllowedError')));
    expect(await shareFile(file)).toBe(false);
  });
});

describe('copyText (COM-A11)', () => {
  it('copia y dice que pudo', async () => {
    const writeText = vi.fn(async () => {});
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await copyText('hola')).toBe(true);
    expect(writeText).toHaveBeenCalledExactlyOnceWith('hola');
  });

  it.each([
    ['negado', { clipboard: { writeText: () => Promise.reject(new Error('no')) } }],
    ['sin portapapeles', {}],
  ])('%s: dice que no pudo', async (_case, navigator) => {
    vi.stubGlobal('navigator', navigator);
    expect(await copyText('hola')).toBe(false);
  });
});

describe('downloadFile (COM-A10)', () => {
  it('baja el archivo con su nombre y suelta la memoria', () => {
    vi.useFakeTimers();
    const revoke = vi.fn();
    vi.stubGlobal(
      'URL',
      Object.assign(URL, { createObjectURL: () => 'blob:rm', revokeObjectURL: revoke }),
    );
    const clicked: HTMLAnchorElement[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      clicked.push(this);
    });
    downloadFile(file);
    expect(clicked[0]?.download).toBe('rm-snatch.png');
    expect(clicked[0]?.href).toBe('blob:rm');
    vi.runAllTimers();
    expect(revoke).toHaveBeenCalledExactlyOnceWith('blob:rm');
    vi.useRealTimers();
  });
});
