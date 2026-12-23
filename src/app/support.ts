/**
 * WhatsApp de «Ayuda» (CTA-A15), o vacío. Llega del entorno del build y no del código porque
 * el repositorio es público. Cómo cargarlo: `.env.example`.
 */
export function supportPhone(): string {
  return import.meta.env.VITE_SUPPORT_WHATSAPP?.trim() ?? '';
}
