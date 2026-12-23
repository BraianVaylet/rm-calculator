import { BRAND } from './brand';

/**
 * Pedir ayuda al autor de la app (CTA-A15): chat directo con el mensaje escrito. `phone` con
 * código de país: wa.me lo pide solo con dígitos.
 */
export function supportWhatsAppUrl(phone: string, { version }: { version: string }): string {
  const text = `Hola, necesito ayuda con ${BRAND.name} (versión ${version}).`;
  return `https://wa.me/${phone.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`;
}
