// Compartir un archivo desde el navegador (spec 019): menú del sistema, portapapeles y descarga.

/** Alcanza para preguntarle al navegador: responde por el tipo, no por el contenido. */
const probe = () => new File([''], 'rm.png', { type: 'image/png' });

/**
 * ¿Hay un menú de compartir que reciba imágenes (COM-A9)? En una compu también puede existir,
 * pero no tiene Instagram ni Facebook: ahí conviene bajar la imagen (COM-A10).
 */
export function canShareImages(): boolean {
  const touch = window.matchMedia?.('(pointer: coarse)').matches === true;
  return touch && navigator.canShare?.({ files: [probe()] }) === true;
}

/**
 * Abre el menú del sistema solo con el archivo. Hay que llamarla en el mismo toque, con el
 * archivo ya armado. `false`: no se pudo abrir. Cerrarlo sin elegir no es una falla.
 */
export async function shareFile(file: File): Promise<boolean> {
  try {
    await navigator.share({ files: [file] });
    return true;
  } catch (error) {
    return error instanceof DOMException && error.name === 'AbortError';
  }
}

/** `false` si el navegador no deja copiar. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

export function downloadFile(file: File): void {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = file.name;
  link.click();
  // La descarga arranca después de este turno.
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
