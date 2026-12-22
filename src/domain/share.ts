import { BRAND } from './brand';

/** Lo que se comparte de un código publicado. `message`: el comentario del profe. */
type SharedAccess = { code: string; message: string | null };

const lines = (...parts: (string | null)[]) => parts.filter(Boolean).join('\n');

/**
 * Para sumar a alguien al box (USO-A22, ACC-A14). El código va en su propia línea y nunca en
 * la dirección: ahí quedaría en el historial.
 */
export function invitationText(access: SharedAccess | null): string {
  return lines(
    `Sumate a ${BRAND.name}, la app del box para registrar tus RMs y saber cuánto cargar: ${BRAND.url}`,
    access && `Código de acceso: ${access.code}`,
    access?.message ?? null,
  );
}

/** Para quien ya usa la app y tiene que cargar el código nuevo (ACC-A16). */
export function accessCodeText({ code, message }: SharedAccess): string {
  return lines(`Código de acceso de ${BRAND.name}: ${code}`, message, BRAND.url);
}

/** Abre WhatsApp con el texto escrito y sin destinatario: se elige ahí. */
export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
